import { NextResponse } from "next/server";
import { z } from "zod";
import { getOwnerSession } from "@/lib/auth";
import { mutateDb } from "@/lib/repository";

const updateCatSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  description: z.string().trim().max(240).optional(),
  display_order: z.number().int().min(0).optional(),
  is_active: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ categoryId: string }> }
) {
  const session = await getOwnerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { categoryId } = await context.params;
  try {
    const body = await request.json();
    const parsed = updateCatSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid data" }, { status: 400 });
    }

    const updated = mutateDb((db) => {
      const cat = db.menu_categories.find(
        (c) => c.id === categoryId && c.restaurant_id === session.restaurantId
      );
      if (!cat) throw new Error("Category not found");

      if (parsed.data.name !== undefined) cat.name = parsed.data.name;
      if (parsed.data.description !== undefined) cat.description = parsed.data.description;
      if (parsed.data.display_order !== undefined) cat.display_order = parsed.data.display_order;
      if (parsed.data.is_active !== undefined) cat.is_active = parsed.data.is_active;

      const now = new Date().toISOString();
      cat.updated_at = now;
      const r = db.restaurants.find((x) => x.id === session.restaurantId);
      if (r) {
        r.has_unpublished_changes = true;
        r.updated_at = now;
      }
      return cat;
    });

    return NextResponse.json({ category: updated });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to update";
    return NextResponse.json({ error: msg }, { status: 404 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ categoryId: string }> }
) {
  const session = await getOwnerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { categoryId } = await context.params;
  try {
    mutateDb((db) => {
      const idx = db.menu_categories.findIndex(
        (c) => c.id === categoryId && c.restaurant_id === session.restaurantId
      );
      if (idx === -1) throw new Error("Category not found");
      db.menu_categories.splice(idx, 1);
      // Remove items in deleted category for clean referential integrity
      db.menu_items = db.menu_items.filter(
        (i) =>
          !(
            i.category_id === categoryId &&
            i.restaurant_id === session.restaurantId
          )
      );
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
