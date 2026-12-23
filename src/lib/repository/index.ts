import fs from "fs";
import path from "path";
import os from "os";
import { createSeedDatabase } from "@/lib/seed";
import {
  DatabaseState,
  MenuSnapshot,
  Restaurant,
  PlanCode,
  VisitSource,
  DeviceType,
  AuditLog,
  AiUsageLog,
  PlatformAiConfig,
} from "@/lib/types";
import { generateId, getTodayKey, slugify, getBaseUrl } from "@/lib/utils";
import { hashPassword, getOwnerSession, getRegisteredAccountsFromCookie, OwnerSessionPayload, RegisteredAccountEntry } from "@/lib/auth";
import { createSupabaseServiceClient, isSupabaseServerConfigured } from "@/lib/supabase/server";

const DATA_DIR =
  process.env.VERCEL === "1"
    ? path.join(os.tmpdir(), "darkfox-data")
    : path.join(process.cwd(), ".data");
const DB_FILE = path.join(DATA_DIR, "darkfox-db.json");

// Global cache for hot-reload safety in Next.js dev mode
const globalForDb = globalThis as unknown as {
  __darkfoxDb?: DatabaseState;
};

function loadDb(): DatabaseState {
  if (globalForDb.__darkfoxDb) {
    return globalForDb.__darkfoxDb;
  }

  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, "utf8");
      const parsed = JSON.parse(raw) as DatabaseState;
      if (parsed && Array.isArray(parsed.restaurants)) {
        if (!Array.isArray(parsed.ai_usage_logs)) {
          parsed.ai_usage_logs = [];
        }
        globalForDb.__darkfoxDb = parsed;
        return parsed;
      }
    }
  } catch {
    // Fall back to fresh seed if file is corrupted
  }

  const seeded = createSeedDatabase();
  saveDb(seeded);
  return seeded;
}

function saveDb(state: DatabaseState): void {
  globalForDb.__darkfoxDb = state;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(state, null, 2), "utf8");
  } catch {
    // Read-only filesystem fallback (e.g. serverless without writable /tmp)
  }
}

export async function ensureDbLoaded(): Promise<DatabaseState> {
  if (isSupabaseServerConfigured()) {
    try {
      const sb = createSupabaseServiceClient();
      if (sb) {
        const { data } = await sb
          .from("darkfox_store")
          .select("state")
          .eq("id", "primary")
          .maybeSingle();
        if (data?.state && Array.isArray((data.state as DatabaseState).restaurants)) {
          const loaded = data.state as DatabaseState;
          if (!Array.isArray(loaded.ai_usage_logs)) loaded.ai_usage_logs = [];
          globalForDb.__darkfoxDb = loaded;
          return loaded;
        }
        // First-time boot: seed Supabase darkfox_store
        const initial = loadDb();
        await sb.from("darkfox_store").upsert(
          { id: "primary", state: initial, updated_at: new Date().toISOString() },
          { onConflict: "id" }
        );
        return initial;
      }
    } catch {
      // Fallback to local file/memory
    }
  }
  return loadDb();
}

export async function persistDbToSupabase(): Promise<void> {
  if (!isSupabaseServerConfigured()) return;
  try {
    const sb = createSupabaseServiceClient();
    if (!sb) return;
    const state = loadDb();
    await sb.from("darkfox_store").upsert(
      { id: "primary", state, updated_at: new Date().toISOString() },
      { onConflict: "id" }
    );
  } catch {
    // Non-fatal
  }
}

export function getDb(): DatabaseState {
  return loadDb();
}

export function mutateDb<T>(fn: (db: DatabaseState) => T): T {
  const db = loadDb();
  const result = fn(db);
  saveDb(db);
  return result;
}

export function appendAuditLog(
  db: DatabaseState,
  entry: Omit<AuditLog, "id" | "created_at">
) {
  db.audit_logs.unshift({
    id: generateId(),
    created_at: new Date().toISOString(),
    ...entry,
  });
  if (db.audit_logs.length > 500) {
    db.audit_logs = db.audit_logs.slice(0, 500);
  }
}

export function appendAiUsageLog(
  db: DatabaseState,
  entry: Omit<AiUsageLog, "id" | "created_at">
) {
  if (!Array.isArray(db.ai_usage_logs)) {
    db.ai_usage_logs = [];
  }
  db.ai_usage_logs.unshift({
    id: generateId(),
    created_at: new Date().toISOString(),
    ...entry,
  });
  if (db.ai_usage_logs.length > 500) {
    db.ai_usage_logs = db.ai_usage_logs.slice(0, 500);
  }
}

export function createUniqueSlug(db: DatabaseState, name: string): string {
  const base = slugify(name);
  let candidate = base;
  let counter = 2;
  while (db.restaurants.some((r) => r.slug === candidate)) {
    candidate = `${base}-${counter}`;
    counter++;
  }
  return candidate;
}

export function registerRestaurantOwner(input: {
  ownerName: string;
  email: string;
  phone: string;
  password: string;
  restaurantName: string;
}): { userId: string; restaurant: Restaurant } {
  return mutateDb((db) => {
    const normalizedEmail = input.email.trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      throw new Error("An account with this email already exists.");
    }

    const now = new Date().toISOString();
    const userId = generateId();
    const restaurantId = generateId();
    const slug = createUniqueSlug(db, input.restaurantName);
    const freePlan = db.plans.find((p) => p.code === "free")!;

    db.users.push({
      id: userId,
      email: normalizedEmail,
      full_name: input.ownerName.trim(),
      phone: input.phone.trim(),
      password_hash: hashPassword(input.password),
      created_at: now,
      updated_at: now,
    });

    const restaurant: Restaurant = {
      id: restaurantId,
      owner_id: userId,
      name: input.restaurantName.trim(),
      slug,
      description: `Welcome to ${input.restaurantName.trim()}. Explore our freshly curated digital menu.`,
      logo_url: "",
      phone: input.phone.trim(),
      email: normalizedEmail,
      address: "",
      city: "",
      state: "",
      google_maps_url: "",
      opening_hours: "10:00 AM – 10:30 PM",
      instagram_url: "",
      website_url: "",
      status: "active",
      is_published: false,
      has_unpublished_changes: true,
      published_at: null,
      created_at: now,
      updated_at: now,
    };
    db.restaurants.push(restaurant);

    db.restaurant_members.push({
      id: generateId(),
      restaurant_id: restaurantId,
      user_id: userId,
      role: "owner",
      created_at: now,
    });

    db.restaurant_settings.push({
      id: generateId(),
      restaurant_id: restaurantId,
      theme: "cafe",
      primary_color: "#3E2723",
      secondary_color: "#C8A27A",
      currency_symbol: "₹",
      show_unavailable_items: true,
      updated_at: now,
    });

    // Seed starter categories so owner can immediately add items
    const defaultCats = ["Starters", "Main Course", "Beverages"];
    defaultCats.forEach((catName, idx) => {
      db.menu_categories.push({
        id: generateId(),
        restaurant_id: restaurantId,
        name: catName,
        description: "",
        display_order: idx + 1,
        is_active: true,
        created_at: now,
        updated_at: now,
      });
    });

    db.qr_codes.push({
      id: generateId(),
      restaurant_id: restaurantId,
      target_url: `${getBaseUrl()}/m/${slug}`,
      scan_count: 0,
      created_at: now,
      updated_at: now,
    });

    db.subscriptions.push({
      id: generateId(),
      restaurant_id: restaurantId,
      plan_id: freePlan.id,
      plan_code: "free",
      status: "active",
      started_at: now,
      renews_at: null,
    });

    appendAuditLog(db, {
      actor_id: userId,
      actor_type: "owner",
      actor_email: normalizedEmail,
      action: "restaurant.registered",
      target_type: "restaurant",
      target_id: restaurantId,
      details: { restaurantName: restaurant.name, slug },
    });

    return { userId, restaurant };
  });
}

export function buildDraftSnapshot(db: DatabaseState, restaurantId: string): MenuSnapshot | null {
  const r = db.restaurants.find((x) => x.id === restaurantId);
  const s = db.restaurant_settings.find((x) => x.restaurant_id === restaurantId);
  if (!r || !s) return null;

  const categories = db.menu_categories
    .filter((c) => c.restaurant_id === restaurantId && c.is_active)
    .sort((a, b) => a.display_order - b.display_order);

  const items = db.menu_items
    .filter((i) => i.restaurant_id === restaurantId)
    .sort((a, b) => a.display_order - b.display_order);

  const banners = db.banners
    .filter((b) => b.restaurant_id === restaurantId && b.is_enabled)
    .sort((a, b) => a.display_order - b.display_order);

  return {
    restaurant: {
      id: r.id,
      name: r.name,
      slug: r.slug,
      description: r.description,
      logo_url: r.logo_url,
      phone: r.phone,
      email: r.email,
      address: r.address,
      city: r.city,
      state: r.state,
      google_maps_url: r.google_maps_url,
      opening_hours: r.opening_hours,
      instagram_url: r.instagram_url,
      website_url: r.website_url,
    },
    settings: {
      theme: s.theme,
      primary_color: s.primary_color,
      secondary_color: s.secondary_color,
      currency_symbol: s.currency_symbol,
      show_unavailable_items: s.show_unavailable_items,
    },
    categories,
    items,
    banners,
  };
}

export async function publishRestaurantMenu(
  restaurantId: string,
  actorUserId: string,
  actorEmail: string
) {
  const result = mutateDb((db) => {
    const r = db.restaurants.find((x) => x.id === restaurantId);
    if (!r) throw new Error("Restaurant not found");
    const snapshot = buildDraftSnapshot(db, restaurantId);
    if (!snapshot) throw new Error("Settings not found");

    const prevVersions = db.menu_versions.filter((v) => v.restaurant_id === restaurantId);
    const nextVersionNumber =
      prevVersions.reduce((max, v) => Math.max(max, v.version_number), 0) + 1;

    const now = new Date().toISOString();
    db.menu_versions.push({
      id: generateId(),
      restaurant_id: restaurantId,
      version_number: nextVersionNumber,
      snapshot,
      published_by: actorUserId,
      created_at: now,
    });

    r.is_published = true;
    r.has_unpublished_changes = false;
    r.published_at = now;
    r.updated_at = now;

    appendAuditLog(db, {
      actor_id: actorUserId,
      actor_type: "owner",
      actor_email: actorEmail,
      action: "menu.published",
      target_type: "restaurant",
      target_id: restaurantId,
      details: { version: nextVersionNumber },
    });

    return { version: nextVersionNumber, published_at: now, snapshot, restaurant: { ...r } };
  });

  // Persist published snapshot to Supabase when configured so any phone scanning the QR code sees it
  if (isSupabaseServerConfigured()) {
    try {
      const sb = createSupabaseServiceClient();
      if (sb) {
        const ownerEmail = result.restaurant.email || actorEmail;
        // 1. Ensure user exists in public.users (required by restaurants.owner_id FK)
        let effectiveOwnerId = result.restaurant.owner_id;
        const { data: existingUser } = await sb
          .from("users")
          .select("id")
          .eq("email", ownerEmail)
          .maybeSingle();

        if (existingUser?.id) {
          effectiveOwnerId = existingUser.id;
        } else {
          await sb.from("users").upsert(
            {
              id: effectiveOwnerId,
              email: ownerEmail,
              full_name: result.restaurant.name,
              phone: result.restaurant.phone || "",
            },
            { onConflict: "id" }
          );
        }

        // 2. Upsert restaurant by slug and retrieve authoritative restaurant ID
        const { data: existingRest } = await sb
          .from("restaurants")
          .select("id")
          .eq("slug", result.restaurant.slug)
          .maybeSingle();

        const targetRestId = existingRest?.id || result.restaurant.id;

        const { error: restErr } = await sb.from("restaurants").upsert(
          {
            id: targetRestId,
            owner_id: effectiveOwnerId,
            name: result.restaurant.name,
            slug: result.restaurant.slug,
            description: result.restaurant.description,
            logo_url: result.restaurant.logo_url,
            phone: result.restaurant.phone,
            email: result.restaurant.email,
            address: result.restaurant.address,
            city: result.restaurant.city,
            state: result.restaurant.state,
            google_maps_url: result.restaurant.google_maps_url,
            opening_hours: result.restaurant.opening_hours,
            instagram_url: result.restaurant.instagram_url,
            website_url: result.restaurant.website_url,
            status: result.restaurant.status,
            is_published: true,
            has_unpublished_changes: false,
            published_at: result.published_at,
          },
          { onConflict: "id" }
        );

        if (restErr) {
          console.error("Supabase restaurant upsert error:", restErr.message);
        }

        // 3. Determine next version_number from Supabase to avoid unique constraint conflicts
        const { data: latestVer } = await sb
          .from("menu_versions")
          .select("version_number")
          .eq("restaurant_id", targetRestId)
          .order("version_number", { ascending: false })
          .limit(1)
          .maybeSingle();

        const nextVer = (latestVer?.version_number || 0) + 1;

        const { error: verErr } = await sb.from("menu_versions").insert({
          restaurant_id: targetRestId,
          version_number: nextVer,
          snapshot: result.snapshot,
          published_by: effectiveOwnerId,
        });

        if (verErr) {
          console.error("Supabase menu_versions insert error:", verErr.message);
        }
      }
    } catch (err) {
      console.error("Supabase publish sync error:", err);
    }
  }

  await persistDbToSupabase();

  return {
    version: result.version,
    published_at: result.published_at,
    snapshot: result.snapshot,
  };
}

export async function getPublishedMenuBySlug(slug: string): Promise<{
  status: "ok" | "not_found" | "suspended" | "unpublished";
  snapshot?: MenuSnapshot;
  restaurantId?: string;
}> {
  if (isSupabaseServerConfigured()) {
    try {
      const sb = createSupabaseServiceClient();
      if (sb) {
        const { data: rest } = await sb
          .from("restaurants")
          .select("id, status, is_published")
          .eq("slug", slug)
          .maybeSingle();
        if (rest) {
          if (rest.status === "suspended") return { status: "suspended" };
          if (!rest.is_published) return { status: "unpublished" };
          const { data: ver } = await sb
            .from("menu_versions")
            .select("snapshot")
            .eq("restaurant_id", rest.id)
            .order("version_number", { ascending: false })
            .limit(1)
            .maybeSingle();
          if (ver?.snapshot) {
            return {
              status: "ok",
              snapshot: ver.snapshot as MenuSnapshot,
              restaurantId: rest.id,
            };
          }
        }
      }
    } catch {
      // Fallback to local/seed store
    }
  }

  await ensureDbLoaded();
  const db = getDb();
  const r = db.restaurants.find((x) => x.slug === slug);
  if (!r) return { status: "not_found" };
  if (r.status === "suspended") return { status: "suspended" };
  if (!r.is_published) return { status: "unpublished" };

  const versions = db.menu_versions
    .filter((v) => v.restaurant_id === r.id)
    .sort((a, b) => b.version_number - a.version_number);

  if (versions.length === 0) return { status: "unpublished" };
  return {
    status: "ok",
    snapshot: versions[0].snapshot,
    restaurantId: r.id,
  };
}

export function recordPublicVisit(input: {
  restaurantId: string;
  sessionId: string;
  source: VisitSource;
  deviceType: DeviceType;
  eventType: "page_view" | "qr_scan" | "category_view" | "item_view" | "search";
  metadata?: Record<string, string | number | boolean>;
}) {
  return mutateDb((db) => {
    const r = db.restaurants.find((x) => x.id === input.restaurantId);
    if (!r || r.status !== "active" || !r.is_published) return;

    const now = new Date().toISOString();
    const today = getTodayKey();

    db.analytics_events.push({
      id: generateId(),
      restaurant_id: input.restaurantId,
      session_id: input.sessionId,
      event_type: input.eventType,
      metadata: input.metadata || {},
      created_at: now,
      is_demo: false,
    });

    if (input.eventType === "page_view" || input.eventType === "qr_scan") {
      // Avoid counting rapid page refreshes as a new unique visitor in same session/day
      const existingSessionToday = db.menu_visits.some(
        (v) =>
          v.restaurant_id === input.restaurantId &&
          v.session_id === input.sessionId &&
          v.visited_at.startsWith(today)
      );

      db.menu_visits.push({
        id: generateId(),
        restaurant_id: input.restaurantId,
        session_id: input.sessionId,
        source: input.source,
        device_type: input.deviceType,
        visited_at: now,
        is_demo: false,
      });

      let daily = db.daily_analytics.find(
        (d) => d.restaurant_id === input.restaurantId && d.day === today
      );
      if (!daily) {
        daily = {
          id: generateId(),
          restaurant_id: input.restaurantId,
          day: today,
          total_visits: 0,
          unique_visitors: 0,
          qr_visits: 0,
          is_demo: false,
        };
        db.daily_analytics.push(daily);
      }
      daily.total_visits += 1;
      if (!existingSessionToday) {
        daily.unique_visitors += 1;
      }
      if (input.source === "qr" || input.eventType === "qr_scan") {
        daily.qr_visits += 1;
        const qr = db.qr_codes.find((q) => q.restaurant_id === input.restaurantId);
        if (qr) qr.scan_count += 1;
      }
    }

    if (input.eventType === "item_view" && typeof input.metadata?.itemId === "string") {
      const itemId = input.metadata.itemId;
      let iv = db.item_views.find(
        (x) => x.restaurant_id === input.restaurantId && x.menu_item_id === itemId
      );
      if (!iv) {
        iv = {
          id: generateId(),
          restaurant_id: input.restaurantId,
          menu_item_id: itemId,
          view_count: 0,
          last_viewed_at: now,
          is_demo: false,
        };
        db.item_views.push(iv);
      }
      iv.view_count += 1;
      iv.last_viewed_at = now;
    }
  });
}

export function getPlatformAiConfig(db: DatabaseState): PlatformAiConfig {
  if (!db.platform_ai_config) {
    db.platform_ai_config = {
      openrouter_api_key: "",
      model: "google/gemini-2.5-flash",
      updated_at: null,
      updated_by: null,
    };
  }
  return db.platform_ai_config;
}

export function getEffectiveAiCredentials(db: DatabaseState): {
  provider: "openrouter" | "demo";
  apiKey: string | null;
  model: string;
} {
  const cfg = getPlatformAiConfig(db);
  const key = cfg.openrouter_api_key || process.env.OPENROUTER_API_KEY || "";
  if (key) {
    return {
      provider: "openrouter",
      apiKey: key,
      model: cfg.model || "google/gemini-2.5-flash",
    };
  }
  return { provider: "demo", apiKey: null, model: "demo" };
}

export function getRestaurantPlanCode(db: DatabaseState, restaurantId: string): PlanCode {
  const sub = db.subscriptions.find((s) => s.restaurant_id === restaurantId);
  return sub?.plan_code || "free";
}

export function hydrateRegisteredAccountIntoDb(entry: RegisteredAccountEntry): Restaurant {
  return mutateDb((db) => {
    const existingRest = db.restaurants.find((r) => r.id === entry.restaurantId);
    if (existingRest) return existingRest;

    const now = entry.createdAt || new Date().toISOString();
    const freePlan = db.plans.find((p) => p.code === "free") || db.plans[0];

    if (!db.users.some((u) => u.id === entry.userId)) {
      db.users.push({
        id: entry.userId,
        email: entry.email,
        full_name: entry.fullName,
        phone: entry.phone,
        password_hash: entry.passwordHash,
        created_at: now,
        updated_at: now,
      });
    }

    const restaurant: Restaurant = {
      id: entry.restaurantId,
      owner_id: entry.userId,
      name: entry.restaurantName,
      slug: entry.restaurantSlug,
      description: `Welcome to ${entry.restaurantName}. Explore our freshly curated digital menu.`,
      logo_url: "",
      phone: entry.phone,
      email: entry.email,
      address: "",
      city: "",
      state: "",
      google_maps_url: "",
      opening_hours: "10:00 AM – 10:30 PM",
      instagram_url: "",
      website_url: "",
      status: "active",
      is_published: false,
      has_unpublished_changes: true,
      published_at: null,
      created_at: now,
      updated_at: now,
    };
    db.restaurants.push(restaurant);

    if (!db.restaurant_members.some((m) => m.restaurant_id === entry.restaurantId && m.user_id === entry.userId)) {
      db.restaurant_members.push({
        id: generateId(),
        restaurant_id: entry.restaurantId,
        user_id: entry.userId,
        role: "owner",
        created_at: now,
      });
    }

    if (!db.restaurant_settings.some((s) => s.restaurant_id === entry.restaurantId)) {
      db.restaurant_settings.push({
        id: generateId(),
        restaurant_id: entry.restaurantId,
        theme: "cafe",
        primary_color: "#3E2723",
        secondary_color: "#C8A27A",
        currency_symbol: "₹",
        show_unavailable_items: true,
        updated_at: now,
      });
    }

    if (!db.menu_categories.some((c) => c.restaurant_id === entry.restaurantId)) {
      ["Starters", "Main Course", "Beverages"].forEach((catName, idx) => {
        db.menu_categories.push({
          id: generateId(),
          restaurant_id: entry.restaurantId,
          name: catName,
          description: "",
          display_order: idx + 1,
          is_active: true,
          created_at: now,
          updated_at: now,
        });
      });
    }

    if (!db.qr_codes.some((q) => q.restaurant_id === entry.restaurantId)) {
      db.qr_codes.push({
        id: generateId(),
        restaurant_id: entry.restaurantId,
        target_url: `${getBaseUrl()}/m/${entry.restaurantSlug}`,
        scan_count: 0,
        created_at: now,
        updated_at: now,
      });
    }

    if (!db.subscriptions.some((s) => s.restaurant_id === entry.restaurantId) && freePlan) {
      db.subscriptions.push({
        id: generateId(),
        restaurant_id: entry.restaurantId,
        plan_id: freePlan.id,
        plan_code: "free",
        status: "active",
        started_at: now,
        renews_at: null,
      });
    }

    return restaurant;
  });
}

export function ensureOwnerRestaurantInDb(
  session: OwnerSessionPayload,
  registeredAccounts: RegisteredAccountEntry[] = []
): Restaurant | null {
  const db = getDb();
  const existing = db.restaurants.find((r) => r.id === session.restaurantId);
  if (existing) return existing;

  const matched = registeredAccounts.find(
    (a) => a.restaurantId === session.restaurantId || a.email.toLowerCase() === session.email.toLowerCase()
  );
  if (matched) {
    return hydrateRegisteredAccountIntoDb(matched);
  }

  if (session.restaurantName && session.restaurantSlug) {
    return hydrateRegisteredAccountIntoDb({
      userId: session.userId,
      email: session.email,
      fullName: session.fullName,
      phone: "",
      passwordHash: "",
      restaurantId: session.restaurantId,
      restaurantName: session.restaurantName,
      restaurantSlug: session.restaurantSlug,
      createdAt: new Date().toISOString(),
    });
  }

  return null;
}

export async function getHydratedOwnerSession(): Promise<OwnerSessionPayload | null> {
  await ensureDbLoaded();
  const session = await getOwnerSession();
  if (!session) return null;
  const regAccounts = await getRegisteredAccountsFromCookie();
  ensureOwnerRestaurantInDb(session, regAccounts);
  return session;
}
