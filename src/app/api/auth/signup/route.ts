import { NextResponse } from "next/server";
import { z } from "zod";
import { registerRestaurantOwner } from "@/lib/repository";
import { createOwnerSessionToken, setOwnerSessionCookie } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";

const signupSchema = z.object({
  ownerName: z.string().trim().min(2, "Owner name is required").max(80),
  email: z.string().trim().email("Valid email is required"),
  phone: z.string().trim().min(7, "Valid phone number is required").max(20),
  password: z.string().min(6, "Password must be at least 6 characters").max(100),
  restaurantName: z.string().trim().min(2, "Restaurant name is required").max(100),
});

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for") || "local";
  const rl = checkRateLimit(`signup:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many signup attempts. Please try again shortly." },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = signupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid signup data" },
        { status: 400 }
      );
    }

    const { userId, restaurant } = registerRestaurantOwner(parsed.data);
    const token = createOwnerSessionToken({
      userId,
      email: parsed.data.email.trim().toLowerCase(),
      fullName: parsed.data.ownerName.trim(),
      restaurantId: restaurant.id,
    });
    await setOwnerSessionCookie(token);

    return NextResponse.json(
      {
        ok: true,
        restaurant: {
          id: restaurant.id,
          name: restaurant.name,
          slug: restaurant.slug,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Signup failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
