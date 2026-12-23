import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, getHydratedOwnerSession, mutateDb, persistDbToSupabase } from "@/lib/repository";
import { generateId } from "@/lib/utils";

const bannerSchema = z.object({
  title: z.string().trim().min(1, "Banner title is required").max(120),
  subtitle: z.string().trim().max(240).optional().default(""),
  promo_text: z.string().trim().max(120).optional().default(""),
  image_url: z.string().trim().optional().default(""),
  is_enabled: z.boolean().optional().default(true),
});

export async function GET() {
  const session = await getHydratedOwnerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const db = getDb();
  const banners = db.banners
    .filter((b) => b.restaurant_id === session.restaurantId)
    .sort((a, b) => a.display_order - b.display_order);
  return NextResponse.json({ banners });
}

export async function POST(request: Request) {
  const session = await getHydratedOwnerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await request.json();
    const parsed = bannerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid banner data" },
        { status: 400 }
      );
    }

    const banner = mutateDb((db) => {
      const existing = db.banners.filter(
        (b) => b.restaurant_id === session.restaurantId
      );
      const maxOrder = existing.reduce((m, b) => Math.max(m, b.display_order), 0);
      const now = new Date().toISOString();
      const created = {
        id: generateId(),
        restaurant_id: session.restaurantId,
        title: parsed.data.title,
        subtitle: parsed.data.subtitle,
        promo_text: parsed.data.promo_text,
        image_url: parsed.data.image_url,
        is_enabled: parsed.data.is_enabled,
        display_order: maxOrder + 1,
        created_at: now,
        updated_at: now,
      };
      db.banners.push(created);
      const r = db.restaurants.find((x) => x.id === session.restaurantId);
      if (r) {
        r.has_unpublished_changes = true;
        r.updated_at = now;
      }
      return created;
    });

    await persistDbToSupabase();
    return NextResponse.json({ banner }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create banner" }, { status: 500 });
  }
}
