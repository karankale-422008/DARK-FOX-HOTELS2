import { NextResponse } from "next/server";
import { z } from "zod";
import { getOwnerSession } from "@/lib/auth";
import { getDb, mutateDb, appendAuditLog } from "@/lib/repository";

const subSchema = z.object({
  plan_code: z.enum(["free", "pro"]),
});

export async function GET() {
  const session = await getOwnerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const db = getDb();
  const subscription = db.subscriptions.find(
    (s) => s.restaurant_id === session.restaurantId
  );
  const plans = db.plans;
  return NextResponse.json({ subscription, plans });
}

export async function PATCH(request: Request) {
  const session = await getOwnerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await request.json();
    const parsed = subSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid plan" }, { status: 400 });
    }

    const updated = mutateDb((db) => {
      const plan = db.plans.find((p) => p.code === parsed.data.plan_code);
      if (!plan) throw new Error("Plan not found");
      const sub = db.subscriptions.find(
        (s) => s.restaurant_id === session.restaurantId
      );
      if (!sub) throw new Error("Subscription not found");

      sub.plan_id = plan.id;
      sub.plan_code = plan.code;
      sub.renews_at =
        plan.code === "pro"
          ? new Date(Date.now() + 30 * 86400000).toISOString()
          : null;

      appendAuditLog(db, {
        actor_id: session.userId,
        actor_type: "owner",
        actor_email: session.email,
        action: "subscription.changed",
        target_type: "subscription",
        target_id: session.restaurantId,
        details: { plan_code: plan.code },
      });

      return sub;
    });

    return NextResponse.json({ subscription: updated });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to update plan";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
