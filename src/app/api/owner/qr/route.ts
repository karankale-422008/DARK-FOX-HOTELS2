import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { getDb, getHydratedOwnerSession } from "@/lib/repository";
import { isSupabaseServerConfigured } from "@/lib/supabase/server";
import { getBaseUrl } from "@/lib/utils";

function resolveRequestOrigin(request: Request): string {
  const host =
    request.headers.get("x-forwarded-host") || request.headers.get("host");
  const proto = request.headers.get("x-forwarded-proto") || "https";
  if (host) {
    const cleanHost = host.split(",")[0].trim();
    const cleanProto = cleanHost.startsWith("localhost") || cleanHost.startsWith("127.0.0.1")
      ? "http"
      : proto.split(",")[0].trim();
    return `${cleanProto}://${cleanHost}`;
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  return getBaseUrl();
}

export async function GET(request: Request) {
  const session = await getHydratedOwnerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const restaurant = db.restaurants.find((r) => r.id === session.restaurantId);
  if (!restaurant) {
    return NextResponse.json({ error: "Restaurant not found" }, { status: 404 });
  }

  const qrRecord = db.qr_codes.find((q) => q.restaurant_id === restaurant.id);
  const baseUrl = resolveRequestOrigin(request);
  // Permanent URL pointing directly to the restaurant's live menu page
  const targetUrl = `${baseUrl}/m/${restaurant.slug}?src=qr`;
  const displayUrl = `${baseUrl}/m/${restaurant.slug}`;

  const [pngDataUrl, svgString] = await Promise.all([
    QRCode.toDataURL(targetUrl, {
      width: 512,
      margin: 2,
      color: { dark: "#18181b", light: "#ffffff" },
    }),
    QRCode.toString(targetUrl, {
      type: "svg",
      margin: 2,
      color: { dark: "#18181b", light: "#ffffff" },
    }),
  ]);

  return NextResponse.json({
    restaurantName: restaurant.name,
    slug: restaurant.slug,
    isPublished: restaurant.is_published,
    targetUrl,
    displayUrl,
    scanCount: qrRecord?.scan_count || 0,
    pngDataUrl,
    svgString,
    needsDatabaseForMultiDevice:
      process.env.VERCEL === "1" && !isSupabaseServerConfigured(),
  });
}
