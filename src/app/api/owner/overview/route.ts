import { NextResponse } from "next/server";
import { getOwnerSession } from "@/lib/auth";
import { getDb, getRestaurantPlanCode } from "@/lib/repository";
import { getTodayKey } from "@/lib/utils";

export async function GET() {
  const session = await getOwnerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const restaurant = db.restaurants.find((r) => r.id === session.restaurantId);
  if (!restaurant) {
    return NextResponse.json({ error: "Restaurant not found" }, { status: 404 });
  }

  const settings = db.restaurant_settings.find(
    (s) => s.restaurant_id === restaurant.id
  );
  const planCode = getRestaurantPlanCode(db, restaurant.id);
  const dailyRows = db.daily_analytics
    .filter((d) => d.restaurant_id === restaurant.id)
    .sort((a, b) => a.day.localeCompare(b.day));

  const today = getTodayKey();
  const todayRow = dailyRows.find((d) => d.day === today);
  const totalVisitors = dailyRows.reduce((sum, d) => sum + d.total_visits, 0);
  const totalQrVisits = dailyRows.reduce((sum, d) => sum + d.qr_visits, 0);
  const todaysVisitors = todayRow?.total_visits || 0;

  const itemViews = db.item_views
    .filter((iv) => iv.restaurant_id === restaurant.id)
    .sort((a, b) => b.view_count - a.view_count)
    .slice(0, 5)
    .map((iv) => {
      const item = db.menu_items.find((i) => i.id === iv.menu_item_id);
      return {
        id: iv.menu_item_id,
        name: item?.name || "Menu Item",
        price_inr: item?.price_inr || 0,
        view_count: iv.view_count,
        is_demo: Boolean(iv.is_demo),
      };
    });

  const recentActivity = db.audit_logs
    .filter(
      (a) =>
        a.target_id === restaurant.id ||
        (a.actor_id === session.userId && a.actor_type === "owner")
    )
    .slice(0, 6);

  const itemCount = db.menu_items.filter(
    (i) => i.restaurant_id === restaurant.id
  ).length;
  const categoryCount = db.menu_categories.filter(
    (c) => c.restaurant_id === restaurant.id
  ).length;

  return NextResponse.json({
    restaurant,
    settings,
    planCode,
    metrics: {
      totalVisitors,
      todaysVisitors,
      totalQrVisits,
      itemCount,
      categoryCount,
      hasDemoData: dailyRows.some((d) => d.is_demo),
    },
    dailyAnalytics: dailyRows.slice(-30),
    topItems: itemViews,
    recentActivity,
  });
}
