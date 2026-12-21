import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { getOwnerSession } from "@/lib/auth";
import { getDb } from "@/lib/repository";
import { getBaseUrl } from "@/lib/utils";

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

  const qrRecord = db.qr_codes.find((q) => q.restaurant_id === restaurant.id);
  const baseUrl = getBaseUrl();
  // Permanent URL pointing strictly to the restaurant slug (with ?src=qr for attribution)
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
  });
}
