import { NextResponse } from "next/server";
import { getOwnerSession } from "@/lib/auth";
import {
  getDb,
  mutateDb,
  getEffectiveAiCredentials,
  appendAiUsageLog,
  appendAuditLog,
} from "@/lib/repository";
import { ExtractedMenuItemDraft, ThemeType } from "@/lib/types";
import { generateId } from "@/lib/utils";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/jpg",
]);

interface StudioDesign {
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

interface StudioPayload {
  design: StudioDesign;
  items: ExtractedMenuItemDraft[];
}

const STUDIO_SYSTEM_PROMPT = `You are an expert hospitality brand designer and menu OCR specialist for DARKFOX.IN.
Analyze the uploaded physical menu card photograph(s) (and any optional owner style note).
Return ONLY a valid JSON object with two top-level keys:
1. "design": {
  "theme": "cafe" or "indian" (choose "indian" if the menu is Indian/South Asian/tandoori/dhaba/biryani, otherwise "cafe"),
  "primary_color": hex color "#RRGGBB" harmonized from the menu card's dominant dark/brand tone,
  "secondary_color": hex color "#RRGGBB" harmonized from the menu card's accent tone,
  "description": concise 1-sentence restaurant tagline matching the menu's style (max 180 chars),
  "banner": {
    "title": catchy hero banner headline (max 60 chars),
    "subtitle": appetizing subtitle (max 140 chars),
    "promo_text": short highlight badge (max 45 chars)
  },
  "rationale": 1 sentence explaining how the theme and colours were derived from the menu card image
}
2. "items": array of every food/drink item visible on the menu card:
  { "name": string, "description": string, "price_inr": number, "category_name": string, "is_veg": boolean }`;

function normalizeStudioResult(
  raw: Record<string, unknown>,
  restaurantName: string
): StudioPayload | null {
  const d = (raw.design || {}) as Record<string, unknown>;
  const rawItems = Array.isArray(raw.items) ? raw.items : [];
  if (rawItems.length === 0) return null;

  const theme: ThemeType = d.theme === "indian" ? "indian" : "cafe";
  const hexRegex = /^#[0-9A-Fa-f]{6}$/;
  const primary =
    typeof d.primary_color === "string" && hexRegex.test(d.primary_color)
      ? d.primary_color
      : theme === "indian"
      ? "#6B1D1D"
      : "#3E2723";
  const secondary =
    typeof d.secondary_color === "string" && hexRegex.test(d.secondary_color)
      ? d.secondary_color
      : theme === "indian"
      ? "#D97706"
      : "#C8A27A";

  const bannerObj = (d.banner || {}) as Record<string, unknown>;

  const items: ExtractedMenuItemDraft[] = rawItems
    .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === "object" && (x as Record<string, unknown>).name))
    .map((x, idx) => ({
      temp_id: `ai-${Date.now()}-${idx}`,
      name: String(x.name),
      description: String(x.description || ""),
      price_inr: Math.max(0, Number(x.price_inr || 0)),
      category_name: String(x.category_name || "Specials"),
      is_veg: typeof x.is_veg === "boolean" ? x.is_veg : true,
    }));

  if (items.length === 0) return null;

  return {
    design: {
      theme,
      primary_color: primary,
      secondary_color: secondary,
      description: String(
        d.description ||
          `${restaurantName} — Curated digital menu crafted from your signature dishes.`
      ),
      banner: {
        title: String(bannerObj.title || `${restaurantName} Specials`),
        subtitle: String(
          bannerObj.subtitle || "Freshly prepared dishes & beverages made to order."
        ),
        promo_text: String(bannerObj.promo_text || "Chef's Selection"),
      },
      rationale: String(
        d.rationale ||
          "Theme and colour palette harmonized from the uploaded menu card."
      ),
    },
    items,
  };
}

async function runOpenAiVision(
  apiKey: string,
  imageDataUrls: string[],
  styleNote: string,
  restaurantName: string
): Promise<StudioPayload | null> {
  try {
    const content: Array<
      | { type: "text"; text: string }
      | { type: "image_url"; image_url: { url: string } }
    > = [
      {
        type: "text",
        text: `${STUDIO_SYSTEM_PROMPT}\nRestaurant Name: "${restaurantName}"\nOwner Style Note: "${styleNote || "Match the uploaded menu card aesthetic"}"`,
      },
      ...imageDataUrls.slice(0, 4).map((url) => ({
        type: "image_url" as const,
        image_url: { url },
      })),
    ];

    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        response_format: { type: "json_object" },
        messages: [{ role: "user", content }],
        max_tokens: 2000,
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const text = data.choices?.[0]?.message?.content;
    if (!text) return null;
    return normalizeStudioResult(JSON.parse(text), restaurantName);
  } catch {
    return null;
  }
}

async function runGeminiVision(
  apiKey: string,
  images: Array<{ mimeType: string; dataUrl: string }>,
  styleNote: string,
  restaurantName: string
): Promise<StudioPayload | null> {
  try {
    const parts: Array<
      | { text: string }
      | { inlineData: { mimeType: string; data: string } }
    > = [
      {
        text: `${STUDIO_SYSTEM_PROMPT}\nRestaurant Name: "${restaurantName}"\nOwner Style Note: "${styleNote || "Match the uploaded menu card aesthetic"}"`,
      },
    ];

    for (const img of images.slice(0, 4)) {
      const base64 = img.dataUrl.includes(",")
        ? img.dataUrl.split(",")[1]
        : img.dataUrl;
      parts.push({
        inlineData: {
          mimeType: img.mimeType || "image/jpeg",
          data: base64,
        },
      });
    }

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: {
            responseMimeType: "application/json",
          },
        }),
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) return null;
    return normalizeStudioResult(JSON.parse(text), restaurantName);
  } catch {
    return null;
  }
}

function buildDemoStudioResult(
  styleNote: string,
  restaurantName: string
): StudioPayload {
  const isIndian =
    /indian|dhaba|tandoor|biryani|masala|royal|thali|curry|spice|naan/.test(
      `${styleNote} ${restaurantName}`.toLowerCase()
    );

  if (isIndian) {
    return {
      design: {
        theme: "indian",
        primary_color: "#6B1D1D",
        secondary_color: "#D97706",
        description: `${restaurantName} — Slow-simmered curries, charcoal-fired tandoori kebabs & hand-rolled breads.`,
        banner: {
          title: `${restaurantName} — Royal Tandoor Feast`,
          subtitle: "Heirloom spices, clay-oven specials & saffron dum classics.",
          promo_text: "Chef's Signature Selection",
        },
        rationale:
          "Analyzed menu card styling and matched with Traditional Indian Style (Warm Ivory, Deep Maroon & Saffron).",
      },
      items: [
        {
          temp_id: `demo-1-${Date.now()}`,
          name: "Smoked Tandoori Paneer Tikka",
          description: "Chargrilled cottage cheese marinated in hung curd and Kashmiri spices.",
          price_inr: 345,
          category_name: "Starters",
          is_veg: true,
        },
        {
          temp_id: `demo-2-${Date.now()}`,
          name: "Kadai Murgh",
          description: "Tender chicken simmered with crushed coriander seeds and bell peppers.",
          price_inr: 460,
          category_name: "Main Course",
          is_veg: false,
        },
        {
          temp_id: `demo-3-${Date.now()}`,
          name: "Butter Garlic Naan",
          description: "Clay-oven leavened flatbread brushed with roasted garlic butter.",
          price_inr: 95,
          category_name: "Indian Breads",
          is_veg: true,
        },
        {
          temp_id: `demo-4-${Date.now()}`,
          name: "Masala Chaas",
          description: "Chilled spiced buttermilk with roasted cumin and fresh mint.",
          price_inr: 110,
          category_name: "Beverages",
          is_veg: true,
        },
      ],
    };
  }

  return {
    design: {
      theme: "cafe",
      primary_color: "#3E2723",
      secondary_color: "#C8A27A",
      description: `${restaurantName} — Specialty single-origin coffee, artisanal sourdough & freshly baked patisserie.`,
      banner: {
        title: `${restaurantName} — Morning Roast & Plates`,
        subtitle: "Small-batch espresso and warm sourdough plates crafted daily.",
        promo_text: "Freshly Brewed Daily",
      },
      rationale:
        "Analyzed menu card styling and matched with Cafe Style (Warm Cream, Dark Espresso & Soft Beige).",
    },
    items: [
      {
        temp_id: `demo-1-${Date.now()}`,
        name: "Single-Origin Pour Over",
        description: "Hand-brewed Chikmagalur estate coffee with caramel & citrus notes.",
        price_inr: 250,
        category_name: "Signature Brews",
        is_veg: true,
      },
      {
        temp_id: `demo-2-${Date.now()}`,
        name: "Avocado Sourdough Tartine",
        description: "Smashed avocado, chili flakes, and whipped feta on toasted sourdough.",
        price_inr: 420,
        category_name: "All-Day Brunch",
        is_veg: true,
      },
      {
        temp_id: `demo-3-${Date.now()}`,
        name: "French Butter Croissant",
        description: "Flaky 27-layer laminated pastry baked golden every morning.",
        price_inr: 195,
        category_name: "Bakery",
        is_veg: true,
      },
    ],
  };
}

export async function POST(request: Request) {
  const session = await getOwnerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      images?: Array<{ name: string; mimeType: string; size: number; dataUrl: string }>;
      styleNote?: string;
    };

    const images = body.images || [];
    const styleNote = (body.styleNote || "").trim().slice(0, 300);

    if (images.length === 0 || images.length > 6) {
      return NextResponse.json(
        { error: "Please upload between 1 and 6 menu card images." },
        { status: 400 }
      );
    }

    for (const img of images) {
      if (!ALLOWED_MIME_TYPES.has(img.mimeType)) {
        return NextResponse.json(
          { error: `Unsupported file type: ${img.mimeType}. Use JPG, PNG, or WebP.` },
          { status: 400 }
        );
      }
      if (img.size > 5 * 1024 * 1024) {
        return NextResponse.json(
          { error: `File "${img.name}" exceeds the 5 MB limit.` },
          { status: 400 }
        );
      }
    }

    const db = getDb();
    const restaurant = db.restaurants.find((r) => r.id === session.restaurantId);
    const restaurantName = restaurant?.name || "Your Restaurant";
    const creds = getEffectiveAiCredentials(db);

    let activeProvider: "openai" | "gemini" | "demo" = "demo";
    let result: StudioPayload | null = null;

    if (creds.provider === "openai" && creds.apiKey) {
      result = await runOpenAiVision(
        creds.apiKey,
        images.map((i) => i.dataUrl),
        styleNote,
        restaurantName
      );
      if (result) activeProvider = "openai";
    } else if (creds.provider === "gemini" && creds.apiKey) {
      result = await runGeminiVision(
        creds.apiKey,
        images,
        styleNote,
        restaurantName
      );
      if (result) activeProvider = "gemini";
    }

    if (!result) {
      activeProvider = "demo";
      result = buildDemoStudioResult(styleNote, restaurantName);
    }

    mutateDb((state) => {
      const now = new Date().toISOString();
      const uploadIds: string[] = [];
      for (const img of images) {
        const upId = generateId();
        uploadIds.push(upId);
        state.menu_uploads.push({
          id: upId,
          restaurant_id: session.restaurantId,
          file_name: img.name,
          file_url: img.dataUrl.slice(0, 120) + "...",
          mime_type: img.mimeType,
          size_bytes: img.size,
          created_at: now,
        });
      }

      const jobId = generateId();
      state.menu_extraction_jobs.push({
        id: jobId,
        restaurant_id: session.restaurantId,
        upload_ids: uploadIds,
        status: "completed",
        provider: activeProvider,
        extracted_payload: result!.items,
        created_at: now,
      });

      const r = state.restaurants.find((x) => x.id === session.restaurantId);
      appendAiUsageLog(state, {
        restaurant_id: session.restaurantId,
        restaurant_name: r?.name || restaurantName,
        restaurant_slug: r?.slug || "",
        user_id: session.userId,
        user_email: session.email,
        feature: "ai_menu_studio",
        provider: activeProvider,
        prompt_or_input: `${images.length} menu image(s) (${images
          .map((i) => i.name)
          .join(", ")
          .slice(0, 80)})${styleNote ? ` • Note: ${styleNote}` : ""}`,
        output_summary: `Theme: ${
          result!.design.theme === "indian" ? "Traditional Indian" : "Cafe Style"
        } (${result!.design.primary_color}) + ${result!.items.length} extracted dishes`,
        status: "completed",
        units: result!.items.length + 1,
      });

      appendAuditLog(state, {
        actor_id: session.userId,
        actor_type: "owner",
        actor_email: session.email,
        action: "menu.ai_studio_analyzed",
        target_type: "restaurant",
        target_id: session.restaurantId,
        details: {
          provider: activeProvider,
          theme: result!.design.theme,
          itemsExtracted: result!.items.length,
        },
      });
    });

    return NextResponse.json({
      provider: activeProvider,
      isDemoMode: activeProvider === "demo",
      design: result.design,
      items: result.items,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to analyze menu card." },
      { status: 500 }
    );
  }
}
