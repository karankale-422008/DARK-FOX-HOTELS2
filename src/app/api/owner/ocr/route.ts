import { NextResponse } from "next/server";
import { getOwnerSession } from "@/lib/auth";
import { mutateDb, appendAuditLog, appendAiUsageLog } from "@/lib/repository";
import { ExtractedMenuItemDraft } from "@/lib/types";
import { generateId } from "@/lib/utils";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/jpg",
]);

const DEMO_EXTRACTED_ITEMS: ExtractedMenuItemDraft[] = [
  {
    temp_id: "ext-1",
    name: "Smoked Tandoori Paneer Tikka",
    description: "Chargrilled cottage cheese cubes marinated in hung curd and Kashmiri spices.",
    price_inr: 345,
    category_name: "Starters",
    is_veg: true,
  },
  {
    temp_id: "ext-2",
    name: "Crispy Lotus Stem Honey Chili",
    description: "Wok-tossed lotus stem glazed with wildflower honey and toasted sesame.",
    price_inr: 310,
    category_name: "Starters",
    is_veg: true,
  },
  {
    temp_id: "ext-3",
    name: "Kadai Murgh",
    description: "Tender chicken simmered with crushed coriander seeds, bell peppers & tomato masala.",
    price_inr: 460,
    category_name: "Main Course",
    is_veg: false,
  },
  {
    temp_id: "ext-4",
    name: "Butter Garlic Naan",
    description: "Clay-oven leavened flatbread finished with roasted garlic and cultured butter.",
    price_inr: 95,
    category_name: "Indian Breads",
    is_veg: true,
  },
  {
    temp_id: "ext-5",
    name: "Masala Chaas",
    description: "Chilled spiced buttermilk with roasted cumin, mint, and black salt.",
    price_inr: 110,
    category_name: "Beverages",
    is_veg: true,
  },
];

async function extractWithOpenAI(
  imageDataUrls: string[]
): Promise<ExtractedMenuItemDraft[] | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  try {
    const content: Array<
      | { type: "text"; text: string }
      | { type: "image_url"; image_url: { url: string } }
    > = [
      {
        type: "text",
        text: 'Extract all food and beverage menu items from these menu card photos. Return ONLY a JSON object with key "items" containing an array of objects: { "name": string, "description": string, "price_inr": number, "category_name": string, "is_veg": boolean }. Use INR numbers without symbols.',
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
        max_tokens: 1500,
      }),
    });

    if (!res.ok) return null;
    const data = await res.json();
    const text = data.choices?.[0]?.message?.content;
    if (!text) return null;
    const parsed = JSON.parse(text) as { items?: Array<Partial<ExtractedMenuItemDraft>> };
    if (!Array.isArray(parsed.items)) return null;

    return parsed.items
      .filter((i) => i.name && typeof i.price_inr === "number")
      .map((i, idx) => ({
        temp_id: `ai-${Date.now()}-${idx}`,
        name: String(i.name),
        description: String(i.description || ""),
        price_inr: Math.max(0, Number(i.price_inr || 0)),
        category_name: String(i.category_name || "Main Course"),
        is_veg: typeof i.is_veg === "boolean" ? i.is_veg : true,
      }));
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
    const body = (await request.json()) as {
      images?: Array<{ name: string; mimeType: string; size: number; dataUrl: string }>;
    };

    const images = body.images || [];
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

    let provider: "openai" | "demo" = "demo";
    let extracted = await extractWithOpenAI(images.map((i) => i.dataUrl));
    if (extracted && extracted.length > 0) {
      provider = "openai";
    } else {
      extracted = DEMO_EXTRACTED_ITEMS.map((item) => ({
        ...item,
        temp_id: `${item.temp_id}-${Date.now()}`,
      }));
    }

    const jobId = mutateDb((db) => {
      const now = new Date().toISOString();
      const uploadIds: string[] = [];
      for (const img of images) {
        const upId = generateId();
        uploadIds.push(upId);
        db.menu_uploads.push({
          id: upId,
          restaurant_id: session.restaurantId,
          file_name: img.name,
          file_url: img.dataUrl.slice(0, 120) + "...",
          mime_type: img.mimeType,
          size_bytes: img.size,
          created_at: now,
        });
      }

      const id = generateId();
      db.menu_extraction_jobs.push({
        id,
        restaurant_id: session.restaurantId,
        upload_ids: uploadIds,
        status: "completed",
        provider,
        extracted_payload: extracted!,
        created_at: now,
      });

      const r = db.restaurants.find((x) => x.id === session.restaurantId);
      appendAiUsageLog(db, {
        restaurant_id: session.restaurantId,
        restaurant_name: r?.name || "Restaurant",
        restaurant_slug: r?.slug || "",
        user_id: session.userId,
        user_email: session.email,
        feature: "ai_menu_ocr",
        provider,
        prompt_or_input: `${images.length} menu image(s): ${images
          .map((i) => i.name)
          .join(", ")
          .slice(0, 120)}`,
        output_summary: `Extracted ${extracted!.length} menu items into editable draft`,
        status: "completed",
        units: extracted!.length,
      });

      appendAuditLog(db, {
        actor_id: session.userId,
        actor_type: "owner",
        actor_email: session.email,
        action: "menu.ocr_extracted",
        target_type: "menu_extraction_job",
        target_id: id,
        details: { provider, itemCount: extracted!.length },
      });

      return id;
    });

    return NextResponse.json({
      jobId,
      provider,
      isDemoMode: provider === "demo",
      items: extracted,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to process menu images." },
      { status: 500 }
    );
  }
}
