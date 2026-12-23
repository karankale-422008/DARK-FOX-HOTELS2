"use client";

import React, { useEffect, useMemo, useState } from "react";
import type { MenuItem, MenuSnapshot } from "@/lib/types";
import { CafeTheme } from "@/components/menu-themes/CafeTheme";
import { IndianTheme } from "@/components/menu-themes/IndianTheme";

interface PublicMenuClientProps {
  slug: string;
  snapshot: MenuSnapshot | null;
  fallbackStatus?: "not_found" | "suspended" | "unpublished";
  source: "qr" | "direct";
}

function getOrCreateAnonSessionId(): string {
  if (typeof window === "undefined") return "anon";
  const key = "darkfox_guest_sid";
  let sid = sessionStorage.getItem(key);
  if (!sid) {
    sid = `g-${Math.random().toString(36).slice(2)}-${Date.now().toString(36)}`;
    sessionStorage.setItem(key, sid);
  }
  return sid;
}

function detectDeviceType(): "mobile" | "tablet" | "desktop" {
  if (typeof window === "undefined") return "mobile";
  const w = window.innerWidth;
  if (w < 640) return "mobile";
  if (w < 1024) return "tablet";
  return "desktop";
}

export function PublicMenuClient({
  slug,
  snapshot,
  fallbackStatus = "not_found",
  source,
}: PublicMenuClientProps) {
  const [activeSnapshot, setActiveSnapshot] = useState<MenuSnapshot | null>(
    snapshot
  );
  const [hydrated, setHydrated] = useState(Boolean(snapshot));
  const [searchQuery, setSearchQuery] = useState("");
  const [vegOnly, setVegOnly] = useState(false);
  const [activeCategoryId, setActiveCategoryId] = useState<string>(
    snapshot?.categories[0]?.id || "all"
  );
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);

  useEffect(() => {
    try {
      const cached = localStorage.getItem(`darkfox_published_${slug}`);
      if (cached) {
        const parsed = JSON.parse(cached) as MenuSnapshot;
        if (parsed && parsed.restaurant && Array.isArray(parsed.items)) {
          setActiveSnapshot(parsed);
          if (parsed.categories[0]?.id) {
            setActiveCategoryId(parsed.categories[0].id);
          }
        }
      }
    } catch {}
    setHydrated(true);
  }, [slug]);

  useEffect(() => {
    if (!activeSnapshot) return;
    const sessionId = getOrCreateAnonSessionId();
    const deviceType = detectDeviceType();
    fetch("/api/public/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        restaurantId: activeSnapshot.restaurant.id,
        sessionId,
        source,
        deviceType,
        eventType: source === "qr" ? "qr_scan" : "page_view",
      }),
    }).catch(() => {});
  }, [activeSnapshot, source]);

  function handleSelectCategory(catId: string) {
    setActiveCategoryId(catId);
    const el = document.getElementById(`cat-${catId}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    if (!activeSnapshot) return;
    const sessionId = getOrCreateAnonSessionId();
    fetch("/api/public/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        restaurantId: activeSnapshot.restaurant.id,
        sessionId,
        source,
        deviceType: detectDeviceType(),
        eventType: "category_view",
        metadata: { categoryId: catId },
      }),
    }).catch(() => {});
  }

  function handleOpenItem(item: MenuItem) {
    setSelectedItem(item);
    if (!activeSnapshot) return;
    const sessionId = getOrCreateAnonSessionId();
    fetch("/api/public/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        restaurantId: activeSnapshot.restaurant.id,
        sessionId,
        source,
        deviceType: detectDeviceType(),
        eventType: "item_view",
        metadata: { itemId: item.id },
      }),
    }).catch(() => {});
  }

  const visibleItems = useMemo(() => {
    if (!activeSnapshot) return [];
    return activeSnapshot.items.filter((item) => {
      if (!activeSnapshot.settings.show_unavailable_items && !item.is_available) {
        return false;
      }
      if (vegOnly && !item.is_veg) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          item.name.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [activeSnapshot, vegOnly, searchQuery]);

  if (!activeSnapshot) {
    if (!hydrated) {
      return (
        <div className="min-h-screen bg-zinc-50 flex items-center justify-center p-6 text-sm text-zinc-500">
          Loading menu...
        </div>
      );
    }
    return (
      <div className="min-h-screen bg-zinc-50 flex items-center justify-center p-6 text-center">
        <div className="max-w-md rounded-2xl border border-zinc-200 bg-white p-8 shadow-xs">
          <h1 className="text-xl font-semibold text-zinc-900">
            {fallbackStatus === "suspended"
              ? "Menu Temporarily Unavailable"
              : fallbackStatus === "unpublished"
              ? "Menu Coming Soon"
              : "Restaurant Menu Not Found"}
          </h1>
          <p className="mt-2 text-sm text-zinc-500">
            {fallbackStatus === "suspended"
              ? "This restaurant menu is currently paused. Please ask your server for assistance."
              : fallbackStatus === "unpublished"
              ? "This restaurant is still preparing its digital menu. Please check back shortly."
              : "The menu link you scanned does not match an active restaurant."}
          </p>
        </div>
      </div>
    );
  }

  const themeProps = {
    snapshot: activeSnapshot,
    visibleItems,
    searchQuery,
    setSearchQuery,
    vegOnly,
    setVegOnly,
    activeCategoryId,
    onSelectCategory: handleSelectCategory,
    selectedItem,
    onOpenItem: handleOpenItem,
    onCloseItem: () => setSelectedItem(null),
  };

  if (activeSnapshot.settings.theme === "indian") {
    return <IndianTheme {...themeProps} />;
  }
  return <CafeTheme {...themeProps} />;
}
