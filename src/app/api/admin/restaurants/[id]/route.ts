import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getAdminSession } from "@/lib/auth";
import { getDb, ensureDbLoaded, mutateDb, persistDbToSupabase, appendAuditLog } from "@/lib/repository";

const adminPatchSchema = z.object({
  status: z.enum(["active", "suspended"]).optional(),
  plan_code: z.enum(["free", "pro"]).optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await ensureDbLoaded();
  const { id } = await context.params;
  const db = getDb();
  const restaurant = db.restaurants.find((r) => r.id === id);
  if (!restaurant) {
    return NextResponse.json({ error: "Restaurant not found" }, { status: 404 });
  }

  const owner = db.users.find((u) => u.id === restaurant.owner_id);
  const settings = db.restaurant_settings.find((s) => s.restaurant_id === id);
  const subscription = db.subscriptions.find((s) => s.restaurant_id === id);
  const categories = db.menu_categories.filter((c) => c.restaurant_id === id);
  const items = db.menu_items.filter((i) => i.restaurant_id === id);
  const dailyAnalytics = db.daily_analytics
    .filter((d) => d.restaurant_id === id)
    .sort((a, b) => a.day.localeCompare(b.day));
  const activity = db.audit_logs
    .filter((a) => a.target_id === id || a.actor_id === restaurant.owner_id)
    .slice(0, 30);

  return NextResponse.json({
    restaurant,
    owner: owner
      ? {
          id: owner.id,
          full_name: owner.full_name,
          email: owner.email,
          phone: owner.phone,
          created_at: owner.created_at,
        }
      : null,
    settings,
    subscription,
    categories,
    items,
    dailyAnalytics,
    activity,
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await ensureDbLoaded();
  const { id } = await context.params;
  try {
    const body = await request.json();
    const parsed = adminPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid update" }, { status: 400 });
    }

    await ensureDbLoaded();
    const updated = mutateDb((db) => {
      const r = db.restaurants.find((x) => x.id === id);
      if (!r) throw new Error("Restaurant not found");

      if (parsed.data.status && parsed.data.status !== r.status) {
        r.status = parsed.data.status;
        r.updated_at = new Date().toISOString();
        appendAuditLog(db, {
          actor_id: session.adminId,
          actor_type: "admin",
          actor_email: session.email,
          action:
            parsed.data.status === "suspended"
              ? "restaurant.suspended"
              : "restaurant.reactivated",
          target_type: "restaurant",
          target_id: r.id,
          details: { restaurantName: r.name, slug: r.slug },
        });
      }

      if (parsed.data.plan_code) {
        const plan = db.plans.find((p) => p.code === parsed.data.plan_code);
        const sub = db.subscriptions.find((s) => s.restaurant_id === id);
        if (plan && sub && sub.plan_code !== plan.code) {
          sub.plan_id = plan.id;
          sub.plan_code = plan.code;
          sub.renews_at =
            plan.code === "pro"
              ? new Date(Date.now() + 30 * 86400000).toISOString()
              : null;
          appendAuditLog(db, {
            actor_id: session.adminId,
            actor_type: "admin",
            actor_email: session.email,
            action: "subscription.admin_updated",
            target_type: "restaurant",
            target_id: r.id,
            details: { plan_code: plan.code },
          });
        }
      }

      return r;
    });

    await persistDbToSupabase();
    revalidatePath(`/m/${updated.slug}`);
    return NextResponse.json({ restaurant: updated });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to update";
    return NextResponse.json({ error: msg }, { status: 404 });
  }
}
