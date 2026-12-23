import { NextResponse } from "next/server";
import { getPublishedMenuBySlug } from "@/lib/repository";
import { checkRateLimit } from "@/lib/rate-limit";

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const ip = request.headers.get("x-forwarded-for") || "local";
  const rl = checkRateLimit(`pub-menu:${ip}`, 120, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  const { slug } = await context.params;
  const result = await getPublishedMenuBySlug(slug);
  if (result.status !== "ok") {
    return NextResponse.json({ status: result.status }, { status: 404 });
  }

  return NextResponse.json({ status: "ok", snapshot: result.snapshot });
}
