import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getDb, ensureDbLoaded } from "@/lib/repository";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await ensureDbLoaded();
  const db = getDb();
  const totalRestaurants = db.restaurants.length;
  const activeRestaurants = db.restaurants.filter((r) => r.status === "active").length;
  const suspendedRestaurants = db.restaurants.filter((r) => r.status === "suspended").length;

  const freeSubscriptions = db.subscriptions.filter((s) => s.plan_code === "free").length;
  const proSubscriptions = db.subscriptions.filter((s) => s.plan_code === "pro").length;

  const totalMenuVisitors = db.daily_analytics.reduce((s, d) => s + d.total_visits, 0);
  const totalQrVisits = db.daily_analytics.reduce((s, d) => s + d.qr_visits, 0);

  // Aggregate daily visitors across the entire platform (last 30 days)
  const dayMap = new Map<string, { day: string; total_visits: number; qr_visits: number }>();
  for (const row of db.daily_analytics) {
    const existing = dayMap.get(row.day) || { day: row.day, total_visits: 0, qr_visits: 0 };
    existing.total_visits += row.total_visits;
    existing.qr_visits += row.qr_visits;
    dayMap.set(row.day, existing);
  }
  const platformDaily = Array.from(dayMap.values())
    .sort((a, b) => a.day.localeCompare(b.day))
    .slice(-30);

  // Top restaurants by traffic
  const topRestaurants = db.restaurants
    .map((r) => {
      const visits = db.daily_analytics
        .filter((d) => d.restaurant_id === r.id)
        .reduce((s, d) => s + d.total_visits, 0);
      const qr = db.daily_analytics
        .filter((d) => d.restaurant_id === r.id)
        .reduce((s, d) => s + d.qr_visits, 0);
      const sub = db.subscriptions.find((s) => s.restaurant_id === r.id);
      return {
        id: r.id,
        name: r.name,
        slug: r.slug,
        city: r.city,
        status: r.status,
        plan: sub?.plan_code || "free",
        totalVisits: visits,
        qrVisits: qr,
      };
    })
    .sort((a, b) => b.totalVisits - a.totalVisits);

  // Registrations over time (grouped by YYYY-MM-DD)
  const regMap = new Map<string, number>();
  for (const r of db.restaurants) {
    const day = r.created_at.slice(0, 10);
    regMap.set(day, (regMap.get(day) || 0) + 1);
  }
  const registrationsOverTime = Array.from(regMap.entries())
    .map(([day, count]) => ({ day, count }))
    .sort((a, b) => a.day.localeCompare(b.day));

  return NextResponse.json({
    metrics: {
      totalRestaurants,
      activeRestaurants,
      suspendedRestaurants,
      totalMenuVisitors,
      totalQrVisits,
      freeSubscriptions,
      proSubscriptions,
    },
    platformDaily,
    registrationsOverTime,
    subscriptionDistribution: [
      { name: "Free Plan", value: freeSubscriptions },
      { name: "Pro Plan", value: proSubscriptions },
    ],
    topRestaurants,
  });
}
