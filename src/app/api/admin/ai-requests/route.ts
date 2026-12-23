import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getDb, ensureDbLoaded } from "@/lib/repository";

export async function GET(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const feature = searchParams.get("feature") || "all";
  const q = (searchParams.get("q") || "").trim().toLowerCase();

  await ensureDbLoaded();
  const db = getDb();
  const allLogs = db.ai_usage_logs || [];

  const totalRequests = allLogs.length;
  const designRequests = allLogs.filter(
    (l) => l.feature === "ai_menu_design" || l.feature === "ai_menu_studio"
  ).length;
  const ocrRequests = allLogs.filter(
    (l) => l.feature === "ai_menu_ocr" || l.feature === "ai_menu_studio"
  ).length;
  const totalUnits = allLogs.reduce((sum, l) => sum + (l.units || 1), 0);

  let filtered = allLogs;
  if (feature !== "all") {
    filtered = filtered.filter((l) => l.feature === feature);
  }
  if (q) {
    filtered = filtered.filter(
      (l) =>
        l.restaurant_name.toLowerCase().includes(q) ||
        l.user_email.toLowerCase().includes(q) ||
        l.prompt_or_input.toLowerCase().includes(q) ||
        l.output_summary.toLowerCase().includes(q)
    );
  }

  return NextResponse.json({
    summary: {
      totalRequests,
      designRequests,
      ocrRequests,
      totalUnits,
    },
    items: filtered.slice(0, 100),
  });
}
