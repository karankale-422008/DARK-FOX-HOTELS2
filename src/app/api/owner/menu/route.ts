import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, getHydratedOwnerSession, mutateDb, persistDbToSupabase, appendAuditLog } from "@/lib/repository";
import { generateId } from "@/lib/utils";

const createItemSchema = z.object({
  category_id: z.string().min(1, "Category is required"),
  name: z.string().trim().min(1, "Item name is required").max(120),
  description: z.string().trim().max(400).optional().default(""),
  price_inr: z.coerce.number().min(0, "Price must be 0 or greater").max(100000),
  image_url: z.string().trim().optional().default(""),
  is_veg: z.boolean().optional().default(true),
  is_available: z.boolean().optional().default(true),
});

export async function GET() {
  const session = await getHydratedOwnerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const restaurant = db.restaurants.find((r) => r.id === session.restaurantId);
  const categories = db.menu_categories
    .filter((c) => c.restaurant_id === session.restaurantId)
    .sort((a, b) => a.display_order - b.display_order);
  const items = db.menu_items
    .filter((i) => i.restaurant_id === session.restaurantId)
    .sort((a, b) => a.display_order - b.display_order);

  return NextResponse.json({ restaurant, categories, items });
}

export async function POST(request: Request) {
  const session = await getHydratedOwnerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = createItemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid item data" },
        { status: 400 }
      );
    }

    const created = mutateDb((db) => {
      const cat = db.menu_categories.find(
        (c) =>
          c.id === parsed.data.category_id &&
          c.restaurant_id === session.restaurantId
      );
      if (!cat) {
        throw new Error("Selected category does not belong to your restaurant.");
      }

      const existingItems = db.menu_items.filter(
        (i) => i.restaurant_id === session.restaurantId
      );
      const maxOrder = existingItems.reduce(
        (m, i) => Math.max(m, i.display_order),
        0
      );

      const now = new Date().toISOString();
      const item = {
        id: generateId(),
        restaurant_id: session.restaurantId,
        category_id: cat.id,
        name: parsed.data.name,
        description: parsed.data.description,
        price_inr: parsed.data.price_inr,
        image_url: parsed.data.image_url,
        is_veg: parsed.data.is_veg,
        is_available: parsed.data.is_available,
        display_order: maxOrder + 1,
        created_at: now,
        updated_at: now,
      };
      db.menu_items.push(item);

      const r = db.restaurants.find((x) => x.id === session.restaurantId);
      if (r) {
        r.has_unpublished_changes = true;
        r.updated_at = now;
      }

      appendAuditLog(db, {
        actor_id: session.userId,
        actor_type: "owner",
        actor_email: session.email,
        action: "menu_item.created",
        target_type: "menu_item",
        target_id: item.id,
        details: { name: item.name, price_inr: item.price_inr },
      });

      return item;
    });

    await persistDbToSupabase();
    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to create item";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
