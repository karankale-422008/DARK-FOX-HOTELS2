import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, getHydratedOwnerSession, mutateDb, persistDbToSupabase } from "@/lib/repository";

const profilePatchSchema = z.object({
  restaurant: z
    .object({
      name: z.string().trim().min(2).max(100).optional(),
      description: z.string().trim().max(500).optional(),
      logo_url: z.string().trim().optional(),
      phone: z.string().trim().max(30).optional(),
      email: z.string().trim().max(120).optional(),
      address: z.string().trim().max(240).optional(),
      city: z.string().trim().max(80).optional(),
      state: z.string().trim().max(80).optional(),
      google_maps_url: z.string().trim().max(300).optional(),
      opening_hours: z.string().trim().max(120).optional(),
      instagram_url: z.string().trim().max(200).optional(),
      website_url: z.string().trim().max(200).optional(),
    })
    .optional(),
  settings: z
    .object({
      theme: z.enum(["cafe", "indian"]).optional(),
      primary_color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
      secondary_color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
      show_unavailable_items: z.boolean().optional(),
    })
    .optional(),
});

export async function GET() {
  const session = await getHydratedOwnerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const db = getDb();
  const restaurant = db.restaurants.find((r) => r.id === session.restaurantId);
  const settings = db.restaurant_settings.find(
    (s) => s.restaurant_id === session.restaurantId
  );
  const subscription = db.subscriptions.find(
    (s) => s.restaurant_id === session.restaurantId
  );
  return NextResponse.json({ restaurant, settings, subscription });
}

export async function PATCH(request: Request) {
  const session = await getHydratedOwnerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await request.json();
    const parsed = profilePatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid profile data" },
        { status: 400 }
      );
    }

    const result = mutateDb((db) => {
      const r = db.restaurants.find((x) => x.id === session.restaurantId);
      const s = db.restaurant_settings.find(
        (x) => x.restaurant_id === session.restaurantId
      );
      if (!r || !s) throw new Error("Restaurant not found");

      const now = new Date().toISOString();
      if (parsed.data.restaurant) {
        Object.assign(r, parsed.data.restaurant);
        r.has_unpublished_changes = true;
        r.updated_at = now;
      }
      if (parsed.data.settings) {
        Object.assign(s, parsed.data.settings);
        s.updated_at = now;
        r.has_unpublished_changes = true;
        r.updated_at = now;
      }
      return { restaurant: r, settings: s };
    });

    await persistDbToSupabase();
    return NextResponse.json(result);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to update";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
