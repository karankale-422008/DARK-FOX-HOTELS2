import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  getHydratedOwnerSession,
  mutateDb,
  persistDbToSupabase,
  appendAuditLog,
  publishRestaurantMenu,
} from "@/lib/repository";
import { generateId } from "@/lib/utils";

const applyStudioSchema = z.object({
  publishNow: z.boolean().optional().default(true),
  replaceExistingItems: z.boolean().optional().default(false),
  restaurant_info: z
    .object({
      name: z.string().trim().max(100).optional(),
      phone: z.string().trim().max(30).optional(),
      address: z.string().trim().max(240).optional(),
      city: z.string().trim().max(80).optional(),
      opening_hours: z.string().trim().max(120).optional(),
    })
    .optional(),
  design: z.object({
    theme: z.enum(["cafe", "indian"]),
    primary_color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
    secondary_color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
    description: z.string().trim().max(500),
    banner: z.object({
      title: z.string().trim().min(1).max(120),
      subtitle: z.string().trim().max(240),
      promo_text: z.string().trim().max(120),
    }),
  }),
  items: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(120),
        description: z.string().trim().max(400).optional().default(""),
        price_inr: z.coerce.number().min(0).max(100000),
        category_name: z.string().trim().min(1).max(80),
        image_url: z.string().trim().optional().default(""),
        is_veg: z.boolean().optional().default(true),
      })
    )
    .min(1, "Keep at least 1 dish to import"),
});

export async function POST(request: Request) {
  const session = await getHydratedOwnerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = applyStudioSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid studio payload" },
        { status: 400 }
      );
    }

    const { importedCount, slug } = mutateDb((db) => {
      const r = db.restaurants.find((x) => x.id === session.restaurantId);
      const s = db.restaurant_settings.find(
        (x) => x.restaurant_id === session.restaurantId
      );
      if (!r || !s) throw new Error("Restaurant not found");

      const now = new Date().toISOString();

      // 1. Apply website theme, colours & extracted restaurant info
      s.theme = parsed.data.design.theme;
      s.primary_color = parsed.data.design.primary_color;
      s.secondary_color = parsed.data.design.secondary_color;
      s.updated_at = now;

      if (parsed.data.design.description) {
        r.description = parsed.data.design.description;
      }
      if (parsed.data.restaurant_info) {
        const info = parsed.data.restaurant_info;
        if (info.name) r.name = info.name;
        if (info.phone) r.phone = info.phone;
        if (info.address) r.address = info.address;
        if (info.city) r.city = info.city;
        if (info.opening_hours) r.opening_hours = info.opening_hours;
      }
      r.has_unpublished_changes = true;
      r.updated_at = now;

      // 2. Replace or prepend hero banner
      if (parsed.data.replaceExistingItems) {
        db.banners = db.banners.filter(
          (b) => b.restaurant_id !== session.restaurantId
        );
        db.menu_items = db.menu_items.filter(
          (i) => i.restaurant_id !== session.restaurantId
        );
        db.menu_categories = db.menu_categories.filter(
          (c) => c.restaurant_id !== session.restaurantId
        );
      }

      const maxBannerOrder = db.banners
        .filter((b) => b.restaurant_id === session.restaurantId)
        .reduce((m, b) => Math.max(m, b.display_order), 0);

      db.banners.unshift({
        id: generateId(),
        restaurant_id: session.restaurantId,
        title: parsed.data.design.banner.title,
        subtitle: parsed.data.design.banner.subtitle,
        promo_text: parsed.data.design.banner.promo_text,
        image_url:
          s.theme === "indian"
            ? "https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=1400&q=80"
            : "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=1400&q=80",
        is_enabled: true,
        display_order: maxBannerOrder + 1,
        created_at: now,
        updated_at: now,
      });

      // 3. Import extracted items into categories & items
      let maxCatOrder = db.menu_categories
        .filter((c) => c.restaurant_id === session.restaurantId)
        .reduce((m, c) => Math.max(m, c.display_order), 0);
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

        const existingItem = db.menu_items.find(
          (i) =>
            i.restaurant_id === session.restaurantId &&
            i.category_id === cat!.id &&
            i.name.toLowerCase() === draft.name.toLowerCase()
        );
        if (existingItem) {
          existingItem.description = draft.description || existingItem.description;
          existingItem.price_inr = draft.price_inr;
          if (draft.image_url) existingItem.image_url = draft.image_url;
          existingItem.is_veg = draft.is_veg;
          existingItem.updated_at = now;
        } else {
          maxItemOrder += 1;
          db.menu_items.push({
            id: generateId(),
            restaurant_id: session.restaurantId,
            category_id: cat.id,
            name: draft.name,
            description: draft.description,
            price_inr: draft.price_inr,
            image_url: draft.image_url || "",
            is_veg: draft.is_veg,
            is_available: true,
            display_order: maxItemOrder,
            created_at: now,
            updated_at: now,
          });
        }
      }

      appendAuditLog(db, {
        actor_id: session.userId,
        actor_type: "owner",
        actor_email: session.email,
        action: "menu.ai_studio_applied",
        target_type: "restaurant",
        target_id: session.restaurantId,
        details: {
          theme: s.theme,
          importedItems: parsed.data.items.length,
          replacedExisting: parsed.data.replaceExistingItems,
        },
      });

      return { importedCount: parsed.data.items.length, slug: r.slug };
    });

    let published = false;
    let snapshot = null;
    if (parsed.data.publishNow) {
      const pub = await publishRestaurantMenu(
        session.restaurantId,
        session.userId,
        session.email
      );
      snapshot = pub.snapshot;
      revalidatePath(`/m/${slug}`);
      published = true;
    } else {
      await persistDbToSupabase();
    }

    return NextResponse.json({
      ok: true,
      importedCount,
      slug,
      published,
      snapshot,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to apply AI Studio";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
