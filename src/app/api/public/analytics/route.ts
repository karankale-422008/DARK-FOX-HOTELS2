import { NextResponse } from "next/server";
import { z } from "zod";
import { ensureDbLoaded, persistDbToSupabase, recordPublicVisit } from "@/lib/repository";
import { checkRateLimit } from "@/lib/rate-limit";

const eventSchema = z.object({
  restaurantId: z.string().min(1),
  sessionId: z.string().min(4).max(80),
  source: z.enum(["qr", "direct", "social", "search"]).default("direct"),
  deviceType: z.enum(["mobile", "tablet", "desktop"]).default("mobile"),
  eventType: z
    .enum(["page_view", "qr_scan", "category_view", "item_view", "search"])
    .default("page_view"),
  metadata: z
    .record(z.string(), z.union([z.string(), z.number(), z.boolean()]))
    .optional(),
});

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for") || "local";
  const rl = checkRateLimit(`pub-analytics:${ip}`, 120, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  try {
    const body = await request.json();
    const parsed = eventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid event" }, { status: 400 });
    }

    await ensureDbLoaded();
    recordPublicVisit(parsed.data);
    await persistDbToSupabase();
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to record event" }, { status: 400 });
  }
}
