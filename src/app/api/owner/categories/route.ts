import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, getHydratedOwnerSession, mutateDb, persistDbToSupabase } from "@/lib/repository";
import { generateId } from "@/lib/utils";

const categorySchema = z.object({
  name: z.string().trim().min(1, "Category name is required").max(80),
  description: z.string().trim().max(240).optional().default(""),
  is_active: z.boolean().optional().default(true),
});

export async function GET() {
  const session = await getHydratedOwnerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const db = getDb();
  const categories = db.menu_categories
    .filter((c) => c.restaurant_id === session.restaurantId)
    .sort((a, b) => a.display_order - b.display_order);
  return NextResponse.json({ categories });
}

export async function POST(request: Request) {
  const session = await getHydratedOwnerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = categorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid category data" },
        { status: 400 }
      );
    }

    const category = mutateDb((db) => {
      const existing = db.menu_categories.filter(
        (c) => c.restaurant_id === session.restaurantId
      );
      const maxOrder = existing.reduce(
        (m, c) => Math.max(m, c.display_order),
        0
      );
      const now = new Date().toISOString();
      const cat = {
        id: generateId(),
        restaurant_id: session.restaurantId,
        name: parsed.data.name,
        description: parsed.data.description,
        display_order: maxOrder + 1,
        is_active: parsed.data.is_active,
        created_at: now,
        updated_at: now,
      };
      db.menu_categories.push(cat);
      const r = db.restaurants.find((x) => x.id === session.restaurantId);
      if (r) {
        r.has_unpublished_changes = true;
        r.updated_at = now;
      }
      return cat;
    });

    await persistDbToSupabase();
    return NextResponse.json({ category }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to create category" },
      { status: 500 }
    );
  }
}
