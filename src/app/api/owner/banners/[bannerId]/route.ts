import { NextResponse } from "next/server";
import { z } from "zod";
import { getOwnerSession } from "@/lib/auth";
import { mutateDb } from "@/lib/repository";

const updateBannerSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  subtitle: z.string().trim().max(240).optional(),
  promo_text: z.string().trim().max(120).optional(),
  image_url: z.string().trim().optional(),
  is_enabled: z.boolean().optional(),
  display_order: z.number().int().min(0).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ bannerId: string }> }
) {
  const session = await getOwnerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { bannerId } = await context.params;
  try {
    const body = await request.json();
    const parsed = updateBannerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid banner data" }, { status: 400 });
    }
    const updated = mutateDb((db) => {
      const b = db.banners.find(
        (x) => x.id === bannerId && x.restaurant_id === session.restaurantId
      );
      if (!b) throw new Error("Banner not found");
      if (parsed.data.title !== undefined) b.title = parsed.data.title;
      if (parsed.data.subtitle !== undefined) b.subtitle = parsed.data.subtitle;
      if (parsed.data.promo_text !== undefined) b.promo_text = parsed.data.promo_text;
      if (parsed.data.image_url !== undefined) b.image_url = parsed.data.image_url;
      if (parsed.data.is_enabled !== undefined) b.is_enabled = parsed.data.is_enabled;
      if (parsed.data.display_order !== undefined) b.display_order = parsed.data.display_order;

      const now = new Date().toISOString();
      b.updated_at = now;
      const r = db.restaurants.find((x) => x.id === session.restaurantId);
      if (r) {
        r.has_unpublished_changes = true;
        r.updated_at = now;
      }
      return b;
    });
    return NextResponse.json({ banner: updated });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to update";
    return NextResponse.json({ error: msg }, { status: 404 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ bannerId: string }> }
) {
  const session = await getOwnerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { bannerId } = await context.params;
  try {
    mutateDb((db) => {
      const idx = db.banners.findIndex(
        (b) => b.id === bannerId && b.restaurant_id === session.restaurantId
      );
      if (idx === -1) throw new Error("Banner not found");
      db.banners.splice(idx, 1);
      const r = db.restaurants.find((x) => x.id === session.restaurantId);
      if (r) {
        r.has_unpublished_changes = true;
        r.updated_at = new Date().toISOString();
      }
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to delete";
    return NextResponse.json({ error: msg }, { status: 404 });
  }
}
