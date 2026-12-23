import { NextResponse } from "next/server";
import {
  getDb,
  getHydratedOwnerSession,
  mutateDb,
  persistDbToSupabase,
  getEffectiveAiCredentials,
  appendAiUsageLog,
  appendAuditLog,
} from "@/lib/repository";
import { ExtractedMenuItemDraft, ThemeType } from "@/lib/types";
import { generateId } from "@/lib/utils";
import {
  enrichMenuItemsWithUniqueImages,
  ensureStandardPriceINR,
} from "@/lib/food-images";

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

interface ExtractedRestaurantInfo {
  name?: string;
  phone?: string;
  address?: string;
  city?: string;
  opening_hours?: string;
}

interface StudioPayload {
  restaurant_info?: ExtractedRestaurantInfo;
  design: StudioDesign;
  items: ExtractedMenuItemDraft[];
}

const STUDIO_SYSTEM_PROMPT = `You are an expert hospitality brand designer and menu OCR specialist for DARKFOX.IN.
Carefully read EVERY word, price, category, contact detail, and visual style from the uploaded physical menu card photograph(s).
Return ONLY a raw JSON object (no markdown fences, no commentary) with these exact keys:
1. "restaurant_info": {
  "name": restaurant name if printed on the menu (or ""),
  "phone": phone number if printed on the menu (or ""),
  "address": street address if printed on the menu (or ""),
  "city": city if printed on the menu (or ""),
  "opening_hours": hours if printed on the menu (or "")
}
2. "design": {
  "theme": "cafe" or "indian" (choose "indian" if the menu features Indian/South Asian/tandoori/dhaba/biryani dishes, otherwise "cafe"),
  "primary_color": hex color "#RRGGBB" matching the menu card's dominant dark/brand color,
  "secondary_color": hex color "#RRGGBB" matching the menu card's accent color,
  "description": 1-sentence restaurant tagline based on the menu's cuisine and vibe (max 180 chars),
  "banner": {
    "title": hero banner headline inspired by the menu (max 60 chars),
    "subtitle": appetizing subtitle (max 140 chars),
    "promo_text": short highlight badge (max 45 chars)
  },
  "rationale": 1 sentence explaining how the theme and colours were extracted from the menu image
}
3. "items": array of EVERY food and beverage item visible on the uploaded menu card(s):
  { "name": string, "description": string, "price_inr": number, "category_name": string, "is_veg": boolean }
IMPORTANT RULES FOR ITEMS:
- Always write an appetizing 1-sentence "description" for every dish/drink even if the menu card only lists the name.
- NEVER set "price_inr" to 0. If a cold drink or bottled item (like Fanta, Coca-Cola, Pepsi, Sprite, Thums Up, Limca, Maaza, Water, Soda) says "MRP" or has no price printed, use its standard Indian MRP in INR (e.g. 40 for Fanta/Coke/Sprite/Pepsi, 20 for bottled water, 60 for 600ml bottle).`;

function extractJsonObject(text: string): Record<string, unknown> | null {
  const cleaned = text.replace(/```json\s*/gi, "").replace(/```/g, "").trim();
  try {
    return JSON.parse(cleaned) as Record<string, unknown>;
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1)) as Record<string, unknown>;
      } catch {
        return null;
      }
    }
    return null;
  }
}

function normalizeStudioResult(
  raw: Record<string, unknown> | null,
  restaurantName: string
): StudioPayload | null {
  if (!raw) return null;
  const d = (raw.design || {}) as Record<string, unknown>;
  const rInfo = (raw.restaurant_info || {}) as Record<string, unknown>;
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
    .filter(
      (x): x is Record<string, unknown> =>
        Boolean(x && typeof x === "object" && (x as Record<string, unknown>).name)
    )
    .map((x, idx) => {
      const itemName = String(x.name);
      const catName = String(x.category_name || "Specials");
      const price = ensureStandardPriceINR(
        itemName,
        catName,
        Number(x.price_inr || 0)
      );
      return {
        temp_id: `ai-${Date.now()}-${idx}`,
        name: itemName,
        description:
          String(x.description || "").trim() ||
          `Freshly prepared ${itemName} served in our signature style.`,
        price_inr: price,
        category_name: catName,
        is_veg: typeof x.is_veg === "boolean" ? x.is_veg : true,
      };
    });

  if (items.length === 0) return null;

  const effectiveName =
    typeof rInfo.name === "string" && rInfo.name.trim()
      ? rInfo.name.trim()
      : restaurantName;

  return {
    restaurant_info: {
      name: typeof rInfo.name === "string" ? rInfo.name.trim() : "",
      phone: typeof rInfo.phone === "string" ? rInfo.phone.trim() : "",
      address: typeof rInfo.address === "string" ? rInfo.address.trim() : "",
      city: typeof rInfo.city === "string" ? rInfo.city.trim() : "",
      opening_hours:
        typeof rInfo.opening_hours === "string" ? rInfo.opening_hours.trim() : "",
    },
    design: {
      theme,
      primary_color: primary,
      secondary_color: secondary,
      description: String(
        d.description ||
          `${effectiveName} — Curated digital menu crafted from your signature dishes.`
      ),
      banner: {
        title: String(bannerObj.title || `${effectiveName} Specials`),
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

async function runOpenRouterVision(
  apiKey: string,
  model: string,
  imageDataUrls: string[],
  styleNote: string,
  restaurantName: string
): Promise<{ payload: StudioPayload | null; error?: string }> {
  try {
    const content: Array<
      | { type: "text"; text: string }
      | { type: "image_url"; image_url: { url: string } }
    > = [
      {
        type: "text",
        text: `${STUDIO_SYSTEM_PROMPT}\nCurrent Restaurant Name: "${restaurantName}"\nOwner Style Note: "${
          styleNote || "Extract all menu items, contact info, and match the uploaded menu card aesthetic"
        }"`,
      },
      ...imageDataUrls.slice(0, 4).map((url) => ({
        type: "image_url" as const,
        image_url: { url },
      })),
    ];

    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL || "https://darkfox.in",
        "X-Title": "DARKFOX.IN",
      },
      body: JSON.stringify({
        model,
        messages: [{ role: "user", content }],
        max_tokens: 3000,
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      return {
        payload: null,
        error: `OpenRouter error (${res.status}): ${errText.slice(0, 180)}`,
      };
    }

    const data = await res.json();
    const text = data.choices?.[0]?.message?.content;
    if (!text) {
      return { payload: null, error: "OpenRouter returned an empty response." };
    }

    const parsedJson = extractJsonObject(text);
    const normalized = normalizeStudioResult(parsedJson, restaurantName);
    if (!normalized) {
      return {
        payload: null,
        error: "Could not parse structured menu items from AI output.",
      };
    }
    return { payload: normalized };
  } catch (err) {
    return {
      payload: null,
      error: err instanceof Error ? err.message : "OpenRouter request failed",
    };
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
      restaurant_info: {},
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
          "Demo Mode: Matched with Traditional Indian Style (Warm Ivory, Deep Maroon & Saffron).",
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
    restaurant_info: {},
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
        "Demo Mode: Matched with Cafe Style (Warm Cream, Dark Espresso & Soft Beige).",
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
  const session = await getHydratedOwnerSession();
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

    let activeProvider: "openrouter" | "demo" = "demo";
    let result: StudioPayload | null = null;

    if (creds.provider === "openrouter" && creds.apiKey) {
      const res = await runOpenRouterVision(
        creds.apiKey,
        creds.model,
        images.map((i) => i.dataUrl),
        styleNote,
        restaurantName
      );
      if (!res.payload) {
        mutateDb((state) => {
          const r = state.restaurants.find((x) => x.id === session.restaurantId);
          appendAiUsageLog(state, {
            restaurant_id: session.restaurantId,
            restaurant_name: r?.name || restaurantName,
            restaurant_slug: r?.slug || "",
            user_id: session.userId,
            user_email: session.email,
            feature: "ai_menu_studio",
            provider: "openrouter",
            prompt_or_input: `${images.length} menu image(s)`,
            output_summary: res.error || "OpenRouter Vision failed",
            status: "failed",
            units: 0,
          });
        });
        return NextResponse.json(
          { error: res.error || "OpenRouter Vision failed to analyze the menu image." },
          { status: 502 }
        );
      }
      result = res.payload;
      activeProvider = "openrouter";
    }

    if (!result) {
      activeProvider = "demo";
      result = buildDemoStudioResult(styleNote, restaurantName);
    }

    // Enrich every extracted item with a UNIQUE, dish-specific food/beverage image
    const pricedItems = result.items.map((item) => ({
      ...item,
      price_inr: ensureStandardPriceINR(
        item.name,
        item.category_name,
        item.price_inr
      ),
    }));
    result.items = await enrichMenuItemsWithUniqueImages(pricedItems, {
      apiKey: creds.apiKey,
      model: creds.model,
    });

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

    await persistDbToSupabase();

    return NextResponse.json({
      provider: activeProvider,
      isDemoMode: activeProvider === "demo",
      restaurant_info: result.restaurant_info || {},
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
