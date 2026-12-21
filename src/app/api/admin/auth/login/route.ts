import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, mutateDb, appendAuditLog } from "@/lib/repository";
import {
  createAdminSessionToken,
  setAdminSessionCookie,
  verifyPassword,
} from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";

const adminLoginSchema = z.object({
  email: z.string().trim().email("Valid email is required"),
  password: z.string().min(1, "Password is required"),
});

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for") || "local";
  const rl = checkRateLimit(`admin-login:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many admin login attempts. Please wait a minute." },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = adminLoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid credentials" },
        { status: 400 }
      );
    }

    const db = getDb();
    const email = parsed.data.email.toLowerCase();
    const admin = db.admin_users.find((a) => a.email.toLowerCase() === email);
    if (!admin || !verifyPassword(parsed.data.password, admin.password_hash)) {
      return NextResponse.json(
        { error: "Invalid administrator credentials." },
        { status: 401 }
      );
    }

    const token = createAdminSessionToken({
      adminId: admin.id,
      email: admin.email,
      fullName: admin.full_name,
      role: admin.role,
    });
    await setAdminSessionCookie(token);

    mutateDb((state) => {
      appendAuditLog(state, {
        actor_id: admin.id,
        actor_type: "admin",
        actor_email: admin.email,
        action: "admin.login",
        target_type: "admin_session",
        target_id: admin.id,
        details: { role: admin.role },
      });
    });

    return NextResponse.json({
      ok: true,
      admin: { email: admin.email, fullName: admin.full_name, role: admin.role },
    });
  } catch {
    return NextResponse.json({ error: "Admin login failed" }, { status: 500 });
  }
}
