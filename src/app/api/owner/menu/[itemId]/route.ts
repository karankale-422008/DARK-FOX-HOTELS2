import { NextResponse } from "next/server";
import { z } from "zod";
import { getOwnerSession } from "@/lib/auth";
import { mutateDb, appendAuditLog } from "@/lib/repository";

const updateItemSchema = z.object({
  category_id: z.string().min(1).optional(),
  name: z.string().trim().min(1).max(120).optional(),
  description: z.string().trim().max(400).optional(),
  price_inr: z.coerce.number().min(0).max(100000).optional(),
  image_url: z.string().trim().optional(),
  is_veg: z.boolean().optional(),
  is_available: z.boolean().optional(),
  display_order: z.number().int().min(0).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ itemId: string }> }
) {
  const session = await getOwnerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { itemId } = await context.params;
  try {
    const body = await request.json();
    const parsed = updateItemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update payload" },
        { status: 400 }
      );
    }

    const updated = mutateDb((db) => {
      const item = db.menu_items.find(
        (i) => i.id === itemId && i.restaurant_id === session.restaurantId
      );
      if (!item) {
        throw new Error("Menu item not found.");
      }

      if (parsed.data.category_id) {
        const cat = db.menu_categories.find(
          (c) =>
            c.id === parsed.data.category_id &&
            c.restaurant_id === session.restaurantId
        );
        if (!cat) {
          throw new Error("Invalid category.");
        }
        item.category_id = cat.id;
      }

      if (parsed.data.name !== undefined) item.name = parsed.data.name;
      if (parsed.data.description !== undefined) item.description = parsed.data.description;
      if (parsed.data.price_inr !== undefined) item.price_inr = parsed.data.price_inr;
      if (parsed.data.image_url !== undefined) item.image_url = parsed.data.image_url;
      if (parsed.data.is_veg !== undefined) item.is_veg = parsed.data.is_veg;
      if (parsed.data.is_available !== undefined) item.is_available = parsed.data.is_available;
      if (parsed.data.display_order !== undefined) item.display_order = parsed.data.display_order;

      const now = new Date().toISOString();
      item.updated_at = now;

      const r = db.restaurants.find((x) => x.id === session.restaurantId);
      if (r) {
        r.has_unpublished_changes = true;
        r.updated_at = now;
      }

      return item;
    });

    return NextResponse.json({ item: updated });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to update item";
    return NextResponse.json({ error: msg }, { status: 404 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ itemId: string }> }
) {
  const session = await getOwnerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { itemId } = await context.params;
  try {
    mutateDb((db) => {
      const idx = db.menu_items.findIndex(
        (i) => i.id === itemId && i.restaurant_id === session.restaurantId
      );
      if (idx === -1) {
        throw new Error("Menu item not found.");
      }
      const [removed] = db.menu_items.splice(idx, 1);

      const now = new Date().toISOString();
      const r = db.restaurants.find((x) => x.id === session.restaurantId);
      if (r) {
        r.has_unpublished_changes = true;
        r.updated_at = now;
      }

      appendAuditLog(db, {
        actor_id: session.userId,
        actor_type: "owner",
        actor_email: session.email,
        action: "menu_item.deleted",
        target_type: "menu_item",
        target_id: itemId,
        details: { name: removed.name },
      });
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to delete item";
    return NextResponse.json({ error: msg }, { status: 404 });
  }
}
