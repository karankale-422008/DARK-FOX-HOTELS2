import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getDb, getHydratedOwnerSession, publishRestaurantMenu } from "@/lib/repository";

export async function POST() {
  const session = await getHydratedOwnerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await publishRestaurantMenu(
      session.restaurantId,
      session.userId,
      session.email
    );
    const db = getDb();
    const r = db.restaurants.find((x) => x.id === session.restaurantId);
    if (r) {
      revalidatePath(`/m/${r.slug}`);
    }
    return NextResponse.json({ ok: true, slug: r?.slug, ...result });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Publish failed";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
