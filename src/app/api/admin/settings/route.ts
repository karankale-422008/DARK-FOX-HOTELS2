import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSession } from "@/lib/auth";
import {
  getDb,
  ensureDbLoaded,
  mutateDb,
  persistDbToSupabase,
  getPlatformAiConfig,
  getEffectiveAiCredentials,
  appendAuditLog,
} from "@/lib/repository";
import { isSupabaseServerConfigured } from "@/lib/supabase/server";

function maskKey(key: string): string {
  if (!key) return "";
  if (key.length <= 10) return "••••••••";
  return `${key.slice(0, 8)}••••••••${key.slice(-4)}`;
}

const patchSchema = z.object({
  openrouter_api_key: z.string().trim().max(300).optional(),
  model: z.string().trim().min(2).max(120).optional(),
  clear_key: z.boolean().optional(),
});

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await ensureDbLoaded();
  const db = getDb();
  const cfg = getPlatformAiConfig(db);
  const effective = getEffectiveAiCredentials(db);
  const envConfigured = Boolean(process.env.OPENROUTER_API_KEY);

  return NextResponse.json({
    supabaseConfigured: isSupabaseServerConfigured(),
    isVercel: process.env.VERCEL === "1",
    ai: {
      effectiveProvider: effective.provider,
      model: cfg.model || "google/gemini-2.5-flash",
      hasKey: Boolean(cfg.openrouter_api_key) || envConfigured,
      source: cfg.openrouter_api_key ? "admin_panel" : envConfigured ? "env" : "none",
      maskedKey: cfg.openrouter_api_key
        ? maskKey(cfg.openrouter_api_key)
        : envConfigured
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

    await ensureDbLoaded();
    mutateDb((db) => {
      const cfg = getPlatformAiConfig(db);
      const now = new Date().toISOString();

      if (parsed.data.model) {
        cfg.model = parsed.data.model;
      }
      if (parsed.data.clear_key) {
        cfg.openrouter_api_key = "";
      } else if (parsed.data.openrouter_api_key) {
        cfg.openrouter_api_key = parsed.data.openrouter_api_key;
      }

      cfg.updated_at = now;
      cfg.updated_by = session.email;

      appendAuditLog(db, {
        actor_id: session.adminId,
        actor_type: "admin",
        actor_email: session.email,
        action: "platform.openrouter_updated",
        target_type: "platform_config",
        target_id: "openrouter",
        details: {
          model: cfg.model,
          keyConfigured: Boolean(cfg.openrouter_api_key),
        },
      });
    });

    await persistDbToSupabase();
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Failed to save OpenRouter settings" },
      { status: 500 }
    );
  }
}
