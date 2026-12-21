import { NextResponse } from "next/server";
import { z } from "zod";
import { getOwnerSession } from "@/lib/auth";
import { mutateDb, appendAuditLog } from "@/lib/repository";
import { generateId } from "@/lib/utils";

const importSchema = z.object({
  items: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(120),
        description: z.string().trim().max(400).optional().default(""),
        price_inr: z.coerce.number().min(0).max(100000),
        category_name: z.string().trim().min(1).max(80),
        is_veg: z.boolean().optional().default(true),
      })
    )
    .min(1, "Select at least one item to import"),
});

export async function POST(request: Request) {
  const session = await getOwnerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = importSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid draft items" },
        { status: 400 }
      );
    }

    const count = mutateDb((db) => {
      const now = new Date().toISOString();
      const cats = db.menu_categories.filter(
        (c) => c.restaurant_id === session.restaurantId
      );
      let maxCatOrder = cats.reduce((m, c) => Math.max(m, c.display_order), 0);
      let maxItemOrder = db.menu_items
        .filter((i) => i.restaurant_id === session.restaurantId)
        .reduce((m, i) => Math.max(m, i.display_order), 0);

      for (const draft of parsed.data.items) {
        let cat = db.menu_categories.find(
          (c) =>
            c.restaurant_id === session.restaurantId &&
            c.name.toLowerCase() === draft.category_name.toLowerCase()
        );
        if (!cat) {
          maxCatOrder += 1;
          cat = {
            id: generateId(),
            restaurant_id: session.restaurantId,
            name: draft.category_name,
            description: "",
            display_order: maxCatOrder,
            is_active: true,
            created_at: now,
            updated_at: now,
          };
          db.menu_categories.push(cat);
        }

        maxItemOrder += 1;
        db.menu_items.push({
          id: generateId(),
          restaurant_id: session.restaurantId,
          category_id: cat.id,
          name: draft.name,
          description: draft.description,
          price_inr: draft.price_inr,
          image_url: "",
          is_veg: draft.is_veg,
          is_available: true,
          display_order: maxItemOrder,
          created_at: now,
          updated_at: now,
        });
      }

      const r = db.restaurants.find((x) => x.id === session.restaurantId);
      if (r) {
        r.has_unpublished_changes = true;
        r.updated_at = now;
      }

      appendAuditLog(db, {
        actor_id: session.userId,
        actor_type: "owner",
        actor_email: session.email,
        action: "menu.ocr_imported_draft",
        target_type: "restaurant",
        target_id: session.restaurantId,
        details: { importedCount: parsed.data.items.length },
      });

      return parsed.data.items.length;
    });

    return NextResponse.json({ ok: true, importedCount: count });
  } catch {
    return NextResponse.json(
      { error: "Failed to import extracted items" },
      { status: 500 }
    );
  }
}
