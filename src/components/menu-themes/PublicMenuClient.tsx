"use client";

import React, { useEffect, useMemo, useState } from "react";
import type { MenuItem, MenuSnapshot } from "@/lib/types";
import { CafeTheme } from "@/components/menu-themes/CafeTheme";
import { IndianTheme } from "@/components/menu-themes/IndianTheme";

interface PublicMenuClientProps {
  snapshot: MenuSnapshot;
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

export function PublicMenuClient({ snapshot, source }: PublicMenuClientProps) {
  const [activeSnapshot, setActiveSnapshot] = useState<MenuSnapshot>(snapshot);
  const [searchQuery, setSearchQuery] = useState("");
  const [vegOnly, setVegOnly] = useState(false);
  const [activeCategoryId, setActiveCategoryId] = useState<string>(
    snapshot.categories[0]?.id || "all"
  );
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);

  useEffect(() => {
    try {
      const cached = localStorage.getItem(
        `darkfox_published_${snapshot.restaurant.slug}`
      );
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
  }, [snapshot.restaurant.slug]);

  useEffect(() => {
    const sessionId = getOrCreateAnonSessionId();
    const deviceType = detectDeviceType();
    fetch("/api/public/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        restaurantId: snapshot.restaurant.id,
        sessionId,
        source,
        deviceType,
        eventType: source === "qr" ? "qr_scan" : "page_view",
      }),
    }).catch(() => {});
  }, [snapshot.restaurant.id, source]);

  function handleSelectCategory(catId: string) {
    setActiveCategoryId(catId);
    const el = document.getElementById(`cat-${catId}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    const sessionId = getOrCreateAnonSessionId();
    fetch("/api/public/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        restaurantId: snapshot.restaurant.id,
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
    const sessionId = getOrCreateAnonSessionId();
    fetch("/api/public/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        restaurantId: snapshot.restaurant.id,
        sessionId,
        source,
        deviceType: detectDeviceType(),
        eventType: "item_view",
        metadata: { itemId: item.id },
      }),
    }).catch(() => {});
  }

  const visibleItems = useMemo(() => {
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
  }, [activeSnapshot.items, activeSnapshot.settings.show_unavailable_items, vegOnly, searchQuery]);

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
