import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSession } from "@/lib/auth";
import {
  getDb,
  mutateDb,
  getPlatformAiConfig,
  getEffectiveAiCredentials,
  appendAuditLog,
} from "@/lib/repository";
import { isSupabaseServerConfigured } from "@/lib/supabase/server";

function maskKey(key: string): string {
  if (!key) return "";
  if (key.length <= 8) return "••••••••";
  return `${key.slice(0, 5)}••••••••${key.slice(-4)}`;
}

const patchSchema = z.object({
  provider: z.enum(["openai", "gemini"]).optional(),
  openai_api_key: z.string().trim().max(300).optional(),
  gemini_api_key: z.string().trim().max(300).optional(),
  clear_openai: z.boolean().optional(),
  clear_gemini: z.boolean().optional(),
});

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const cfg = getPlatformAiConfig(db);
  const effective = getEffectiveAiCredentials(db);

  const openaiFromEnv = Boolean(process.env.OPENAI_API_KEY);
  const geminiFromEnv = Boolean(process.env.GEMINI_API_KEY);

  return NextResponse.json({
    supabaseConfigured: isSupabaseServerConfigured(),
    ai: {
      selectedProvider: cfg.provider,
      effectiveProvider: effective.provider,
      hasOpenAiKey: Boolean(cfg.openai_api_key) || openaiFromEnv,
      openAiSource: cfg.openai_api_key ? "admin_panel" : openaiFromEnv ? "env" : "none",
      openAiMasked: cfg.openai_api_key
        ? maskKey(cfg.openai_api_key)
        : openaiFromEnv
        ? "Configured via ENV"
        : "",
      hasGeminiKey: Boolean(cfg.gemini_api_key) || geminiFromEnv,
      geminiSource: cfg.gemini_api_key ? "admin_panel" : geminiFromEnv ? "env" : "none",
      geminiMasked: cfg.gemini_api_key
        ? maskKey(cfg.gemini_api_key)
        : geminiFromEnv
        ? "Configured via ENV"
        : "",
      updatedAt: cfg.updated_at,
      updatedBy: cfg.updated_by,
    },
  });
}

export async function PATCH(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid settings payload" },
        { status: 400 }
      );
    }

    mutateDb((db) => {
      const cfg = getPlatformAiConfig(db);
      const now = new Date().toISOString();

      if (parsed.data.provider) {
        cfg.provider = parsed.data.provider;
      }
      if (parsed.data.clear_openai) {
        cfg.openai_api_key = "";
      } else if (parsed.data.openai_api_key) {
        cfg.openai_api_key = parsed.data.openai_api_key;
      }

      if (parsed.data.clear_gemini) {
        cfg.gemini_api_key = "";
      } else if (parsed.data.gemini_api_key) {
        cfg.gemini_api_key = parsed.data.gemini_api_key;
      }

      cfg.updated_at = now;
      cfg.updated_by = session.email;

      appendAuditLog(db, {
        actor_id: session.adminId,
        actor_type: "admin",
        actor_email: session.email,
        action: "platform.ai_settings_updated",
        target_type: "platform_config",
        target_id: "ai_vision",
        details: {
          provider: cfg.provider,
          openAiConfigured: Boolean(cfg.openai_api_key),
          geminiConfigured: Boolean(cfg.gemini_api_key),
        },
      });
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Failed to save AI settings" },
      { status: 500 }
    );
  }
}
