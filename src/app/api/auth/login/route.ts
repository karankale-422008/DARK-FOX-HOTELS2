import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getDb,
  ensureDbLoaded,
  persistDbToSupabase,
  hydrateRegisteredAccountIntoDb,
} from "@/lib/repository";
import {
  createOwnerSessionToken,
  setOwnerSessionCookie,
  getRegisteredAccountsFromCookie,
  verifyPassword,
} from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";

const loginSchema = z.object({
  email: z.string().trim().email("Valid email is required"),
  password: z.string().min(1, "Password is required"),
});

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for") || "local";
  const rl = checkRateLimit(`owner-login:${ip}`, 25, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Please wait a minute." },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid credentials" },
        { status: 400 }
      );
    }

    await ensureDbLoaded();
    const db = getDb();
    const email = parsed.data.email.toLowerCase();
    let user = db.users.find((u) => u.email.toLowerCase() === email);
    let restaurant = user
      ? (() => {
          const membership = db.restaurant_members.find(
            (m) => m.user_id === user!.id
          );
          return membership
            ? db.restaurants.find((r) => r.id === membership.restaurant_id)
            : db.restaurants.find((r) => r.owner_id === user!.id);
        })()
      : undefined;

    // Fallback for newly registered accounts across serverless instances
    if (!user) {
      const regAccounts = await getRegisteredAccountsFromCookie();
      const matched = regAccounts.find(
        (a) => a.email.toLowerCase() === email
      );
      if (matched && verifyPassword(parsed.data.password, matched.passwordHash)) {
        restaurant = hydrateRegisteredAccountIntoDb(matched);
        await persistDbToSupabase();
        const refreshedDb = getDb();
        user = refreshedDb.users.find((u) => u.id === matched.userId);
      }
    }

    if (!user || !verifyPassword(parsed.data.password, user.password_hash)) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    if (!restaurant) {
      return NextResponse.json(
        { error: "No restaurant associated with this account." },
        { status: 403 }
      );
    }

    const token = createOwnerSessionToken({
      userId: user.id,
      email: user.email,
      fullName: user.full_name,
      restaurantId: restaurant.id,
      restaurantName: restaurant.name,
      restaurantSlug: restaurant.slug,
    });
    await setOwnerSessionCookie(token);

    return NextResponse.json({
      ok: true,
      restaurant: { id: restaurant.id, name: restaurant.name, slug: restaurant.slug },
    });
  } catch {
    return NextResponse.json({ error: "Login failed" }, { status: 500 });
  }
}
