import crypto from "crypto";
import { cookies } from "next/headers";

export const OWNER_COOKIE_NAME = "darkfox_owner_session";
export const ADMIN_COOKIE_NAME = "darkfox_admin_session";
export const REGISTERED_ACCOUNTS_COOKIE = "darkfox_reg_accounts";

export interface OwnerSessionPayload {
  type: "owner";
  userId: string;
  email: string;
  fullName: string;
  restaurantId: string;
  restaurantName?: string;
  restaurantSlug?: string;
  exp: number;
}

export interface RegisteredAccountEntry {
  userId: string;
  email: string;
  fullName: string;
  phone: string;
  passwordHash: string;
  restaurantId: string;
  restaurantName: string;
  restaurantSlug: string;
  createdAt: string;
}

export interface AdminSessionPayload {
  type: "admin";
  adminId: string;
  email: string;
  fullName: string;
  role: "super_admin" | "support";
  exp: number;
}

function getSessionSecret(): string {
  return (
    process.env.AUTH_SESSION_SECRET ||
    "darkfox-local-demo-secret-do-not-use-in-production"
  );
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  try {
    const keyBuf = Buffer.from(keyHex, "hex");
    const derivedBuf = crypto.scryptSync(password, salt, 64);
    if (keyBuf.length !== derivedBuf.length) return false;
    return crypto.timingSafeEqual(keyBuf, derivedBuf);
  } catch {
    return false;
  }
}

function signToken(payload: object): string {
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

function verifyToken<T extends { exp: number }>(token: string | undefined): T | null {
  if (!token) return null;
  const dotIdx = token.indexOf(".");
  if (dotIdx <= 0) return null;
  const encoded = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");

  try {
    const sigBuf = Buffer.from(sig);
    const expectedBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expectedBuf.length) return null;
    if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

    const decoded = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as T;
    if (!decoded || typeof decoded.exp !== "number" || Date.now() > decoded.exp) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export async function getOwnerSession(): Promise<OwnerSessionPayload | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(OWNER_COOKIE_NAME)?.value;
  const parsed = verifyToken<OwnerSessionPayload>(raw);
  if (!parsed || parsed.type !== "owner") return null;
  return parsed;
}

export async function getAdminSession(): Promise<AdminSessionPayload | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  const parsed = verifyToken<AdminSessionPayload>(raw);
  if (!parsed || parsed.type !== "admin") return null;
  return parsed;
}

export function createOwnerSessionToken(
  payload: Omit<OwnerSessionPayload, "type" | "exp">
): string {
  return signToken({
    type: "owner",
    ...payload,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
  });
}

export function createAdminSessionToken(
  payload: Omit<AdminSessionPayload, "type" | "exp">
): string {
  return signToken({
    type: "admin",
    ...payload,
    exp: Date.now() + 24 * 60 * 60 * 1000,
  });
}

export async function setOwnerSessionCookie(token: string) {
  const cookieStore = await cookies();
  const isHttps = process.env.NEXT_PUBLIC_APP_URL?.startsWith("https://") ?? false;
  cookieStore.set(OWNER_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: isHttps,
    maxAge: 7 * 24 * 60 * 60,
  });
}

export async function setAdminSessionCookie(token: string) {
  const cookieStore = await cookies();
  const isHttps = process.env.NEXT_PUBLIC_APP_URL?.startsWith("https://") ?? false;
  cookieStore.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: isHttps,
    maxAge: 24 * 60 * 60,
  });
}

export async function clearOwnerSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(OWNER_COOKIE_NAME);
}

export async function clearAdminSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_COOKIE_NAME);
}

export async function getRegisteredAccountsFromCookie(): Promise<RegisteredAccountEntry[]> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(REGISTERED_ACCOUNTS_COOKIE)?.value;
  const parsed = verifyToken<{ accounts: RegisteredAccountEntry[]; exp: number }>(raw);
  if (!parsed || !Array.isArray(parsed.accounts)) return [];
  return parsed.accounts;
}

export async function appendRegisteredAccountCookie(entry: RegisteredAccountEntry) {
  const existing = await getRegisteredAccountsFromCookie();
  const filtered = existing.filter(
    (a) => a.email.toLowerCase() !== entry.email.toLowerCase()
  );
  const next = [entry, ...filtered].slice(0, 5);
  const token = signToken({
    accounts: next,
    exp: Date.now() + 30 * 24 * 60 * 60 * 1000,
  });
  const cookieStore = await cookies();
  const isHttps = process.env.NEXT_PUBLIC_APP_URL?.startsWith("https://") ?? false;
  cookieStore.set(REGISTERED_ACCOUNTS_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: isHttps,
    maxAge: 30 * 24 * 60 * 60,
  });
}
