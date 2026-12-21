import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getDb } from "@/lib/repository";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const users = db.users.map((u) => {
    const r = db.restaurants.find((rest) => rest.owner_id === u.id);
    return {
      id: u.id,
      full_name: u.full_name,
      email: u.email,
      phone: u.phone,
      created_at: u.created_at,
      restaurantName: r?.name || "—",
      restaurantId: r?.id || "",
    };
  });

  return NextResponse.json({
    auditLogs: db.audit_logs.slice(0, 100),
    users,
  });
}
