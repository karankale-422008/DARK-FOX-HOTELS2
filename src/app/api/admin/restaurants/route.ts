import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getDb, ensureDbLoaded } from "@/lib/repository";

export async function GET(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const query = (searchParams.get("q") || "").trim().toLowerCase();
  const statusFilter = searchParams.get("status") || "all";
  const planFilter = searchParams.get("plan") || "all";
  const page = Math.max(1, Number(searchParams.get("page") || "1"));
  const pageSize = Math.min(50, Math.max(1, Number(searchParams.get("pageSize") || "10")));

  await ensureDbLoaded();
  const db = getDb();

  let rows = db.restaurants.map((r) => {
    const owner = db.users.find((u) => u.id === r.owner_id);
    const sub = db.subscriptions.find((s) => s.restaurant_id === r.id);
    const settings = db.restaurant_settings.find((s) => s.restaurant_id === r.id);
    const totalVisitors = db.daily_analytics
      .filter((d) => d.restaurant_id === r.id)
      .reduce((sum, d) => sum + d.total_visits, 0);

    return {
      id: r.id,
      name: r.name,
      slug: r.slug,
      city: r.city,
      ownerName: owner?.full_name || "Owner",
      ownerEmail: owner?.email || r.email,
      createdAt: r.created_at,
      status: r.status,
      isPublished: r.is_published,
      theme: settings?.theme || "cafe",
      planCode: sub?.plan_code || "free",
      totalVisitors,
    };
  });

  if (query) {
    rows = rows.filter(
      (r) =>
        r.name.toLowerCase().includes(query) ||
        r.ownerEmail.toLowerCase().includes(query) ||
        r.id.toLowerCase().includes(query) ||
        r.slug.toLowerCase().includes(query)
    );
  }
  if (statusFilter !== "all") {
    rows = rows.filter((r) => r.status === statusFilter);
  }
  if (planFilter !== "all") {
    rows = rows.filter((r) => r.planCode === planFilter);
  }

  rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const total = rows.length;
  const start = (page - 1) * pageSize;
  const items = rows.slice(start, start + pageSize);

  return NextResponse.json({
    items,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  });
}
