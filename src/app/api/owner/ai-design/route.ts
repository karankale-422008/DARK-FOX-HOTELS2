import { NextResponse } from "next/server";
import { z } from "zod";
import { getOwnerSession } from "@/lib/auth";
import { mutateDb, appendAuditLog, appendAiUsageLog } from "@/lib/repository";
import { generateId } from "@/lib/utils";
import type { ThemeType } from "@/lib/types";

const generateSchema = z.object({
  action: z.literal("generate"),
  prompt: z.string().trim().min(3, "Please describe your restaurant style or vibe").max(400),
});

const applySchema = z.object({
  action: z.literal("apply"),
  design: z.object({
    theme: z.enum(["cafe", "indian"]),
    primary_color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
    secondary_color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
    description: z.string().trim().max(500),
    banner: z.object({
      title: z.string().trim().min(1).max(120),
      subtitle: z.string().trim().max(240),
      promo_text: z.string().trim().max(120),
    }),
  }),
});

interface AiDesignSuggestion {
  theme: ThemeType;
  primary_color: string;
  secondary_color: string;
  description: string;
  banner: {
    title: string;
    subtitle: string;
    promo_text: string;
  };
  rationale: string;
}

function generateSmartDemoDesign(prompt: string, restaurantName: string): AiDesignSuggestion {
  const lower = prompt.toLowerCase();
  const isIndian =
    /indian|dhaba|tandoor|biryani|masala|royal|mughlai|thali|curry|spice|heritage|rajasthani|punjabi|south indian|dosa/.test(
      lower
    );

  if (isIndian) {
    const isRoyal = /royal|heritage|palace|nawabi|mughlai/.test(lower);
    return {
      theme: "indian",
      primary_color: isRoyal ? "#5B1414" : "#7C2D12",
      secondary_color: "#D97706",
      description: `${restaurantName} — Authentic heirloom spices, slow-simmered gravies, and charcoal-fired tandoori delicacies crafted fresh daily.`,
      banner: {
        title: isRoyal ? "Royal Heritage Feast" : "Signature Tandoor & Dum Specials",
        subtitle: "Hand-ground masalas, clay-oven breads & saffron-infused classics.",
        promo_text: "Chef's Tasting Thali Available",
      },
      rationale:
        "Selected Traditional Indian Style with warm ivory canvas, deep maroon primary headers, and saffron accents to highlight rich Indian hospitality.",
    };
  }

  const isCoastalOrMatcha = /coastal|goa|matcha|green|botanical|garden/.test(lower);
  return {
    theme: "cafe",
    primary_color: isCoastalOrMatcha ? "#2D4A3E" : "#3E2723",
    secondary_color: isCoastalOrMatcha ? "#C89B6E" : "#C8A27A",
    description: `${restaurantName} — Specialty single-origin brews, naturally leavened sourdough plates, and artisanal patisserie.`,
    banner: {
      title: isCoastalOrMatcha ? "Botanical Brews & All-Day Brunch" : "Morning Roast & Artisanal Bakery",
      subtitle: "Small-batch espresso & warm pastries baked fresh every morning.",
      promo_text: "Pair any pour-over with a croissant",
    },
    rationale:
      "Selected Cafe Style with warm cream editorial cards, rich espresso/botanical primary tones, and warm beige accents for high mobile readability.",
  };
}

async function generateWithOpenAI(
  prompt: string,
  restaurantName: string
): Promise<AiDesignSuggestion | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              'You are a hospitality brand & menu UI designer. Return ONLY JSON with keys: theme ("cafe" or "indian"), primary_color (hex #RRGGBB), secondary_color (hex #RRGGBB), description (max 180 chars), banner ({ title, subtitle, promo_text }), rationale (1 sentence).',
          },
          {
            role: "user",
            content: `Restaurant: "${restaurantName}". Design brief: "${prompt}"`,
          },
        ],
        max_tokens: 450,
      }),
    });

    if (!res.ok) return null;
    const data = await res.json();
    const raw = data.choices?.[0]?.message?.content;
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AiDesignSuggestion>;
    if (!parsed.theme || !parsed.primary_color || !parsed.secondary_color || !parsed.banner) {
      return null;
    }
    return {
      theme: parsed.theme === "indian" ? "indian" : "cafe",
      primary_color: parsed.primary_color,
      secondary_color: parsed.secondary_color,
      description: String(parsed.description || ""),
      banner: {
        title: String(parsed.banner.title || restaurantName),
        subtitle: String(parsed.banner.subtitle || ""),
        promo_text: String(parsed.banner.promo_text || ""),
      },
      rationale: String(parsed.rationale || "Tailored to your restaurant brief."),
    };
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  const session = await getOwnerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();

    if (body?.action === "apply") {
      const parsed = applySchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Invalid design payload" },
          { status: 400 }
        );
      }

      mutateDb((db) => {
        const r = db.restaurants.find((x) => x.id === session.restaurantId);
        const s = db.restaurant_settings.find((x) => x.restaurant_id === session.restaurantId);
        if (!r || !s) throw new Error("Restaurant not found");

        const now = new Date().toISOString();
        s.theme = parsed.data.design.theme;
        s.primary_color = parsed.data.design.primary_color;
        s.secondary_color = parsed.data.design.secondary_color;
        s.updated_at = now;

        if (parsed.data.design.description) {
          r.description = parsed.data.design.description;
        }
        r.has_unpublished_changes = true;
        r.updated_at = now;

        // Add or update top hero banner
        const existingBanners = db.banners.filter(
          (b) => b.restaurant_id === session.restaurantId
        );
        const maxOrder = existingBanners.reduce((m, b) => Math.max(m, b.display_order), 0);
        db.banners.unshift({
          id: generateId(),
          restaurant_id: session.restaurantId,
          title: parsed.data.design.banner.title,
          subtitle: parsed.data.design.banner.subtitle,
          promo_text: parsed.data.design.banner.promo_text,
          image_url:
            parsed.data.design.theme === "indian"
              ? "https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=1400&q=80"
              : "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=1400&q=80",
          is_enabled: true,
          display_order: maxOrder + 1,
          created_at: now,
          updated_at: now,
        });

        appendAuditLog(db, {
          actor_id: session.userId,
          actor_type: "owner",
          actor_email: session.email,
          action: "menu.ai_design_applied",
          target_type: "restaurant",
          target_id: session.restaurantId,
          details: {
            theme: s.theme,
            primary_color: s.primary_color,
            secondary_color: s.secondary_color,
          },
        });
      });

      return NextResponse.json({ ok: true });
    }

    const parsed = generateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Please enter a design prompt" },
        { status: 400 }
      );
    }

    let restaurantName = "Your Restaurant";
    mutateDb((db) => {
      const r = db.restaurants.find((x) => x.id === session.restaurantId);
      if (r) restaurantName = r.name;
    });

    let provider: "openai" | "demo" = "demo";
    let design = await generateWithOpenAI(parsed.data.prompt, restaurantName);
    if (design) {
      provider = "openai";
    } else {
      design = generateSmartDemoDesign(parsed.data.prompt, restaurantName);
    }

    mutateDb((db) => {
      const r = db.restaurants.find((x) => x.id === session.restaurantId);
      appendAiUsageLog(db, {
        restaurant_id: session.restaurantId,
        restaurant_name: r?.name || restaurantName,
        restaurant_slug: r?.slug || "",
        user_id: session.userId,
        user_email: session.email,
        feature: "ai_menu_design",
        provider,
        prompt_or_input: parsed.data.prompt,
        output_summary: `Theme: ${design!.theme === "indian" ? "Traditional Indian" : "Cafe Style"} (${design!.primary_color} / ${design!.secondary_color}) + Hero Banner`,
        status: "completed",
        units: 1,
      });
    });

    return NextResponse.json({
      provider,
      isDemoMode: provider === "demo",
      design,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to generate AI menu design." },
      { status: 500 }
    );
  }
}
