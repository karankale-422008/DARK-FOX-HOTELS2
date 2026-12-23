"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  UtensilsCrossed,
  Palette,
  Store,
  QrCode,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  ExternalLink,
  PanelLeftClose,
  PanelLeftOpen,
  Rocket,
  CheckCircle2,
} from "lucide-react";
import { DarkfoxLogo } from "@/components/brand/DarkfoxLogo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface OwnerShellProps {
  restaurantName: string;
  slug: string;
  isPublished: boolean;
  hasUnpublishedChanges: boolean;
  planCode: "free" | "pro";
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/dashboard/menu", label: "Menu Management", icon: UtensilsCrossed },
  { href: "/dashboard/appearance", label: "Appearance & Banners", icon: Palette },
  { href: "/dashboard/qr-code", label: "QR Code", icon: QrCode },
  { href: "/dashboard/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/dashboard/profile", label: "Restaurant Profile", icon: Store },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

export function OwnerShell({
  restaurantName,
  slug,
  isPublished,
  hasUnpublishedChanges,
  planCode,
  children,
}: OwnerShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishedToast, setPublishedToast] = useState(false);
  const [clientPublished, setClientPublished] = useState(isPublished);
  const [clientDirty, setClientDirty] = useState(hasUnpublishedChanges);

  useEffect(() => {
    setClientPublished(isPublished);
    setClientDirty(hasUnpublishedChanges);
    try {
      if (!isPublished && localStorage.getItem(`darkfox_published_${slug}`)) {
        setClientPublished(true);
        setClientDirty(false);
      }
    } catch {}
  }, [isPublished, hasUnpublishedChanges, slug]);

  async function handlePublish() {
    // Allow active page (e.g. AI Menu Studio) to intercept Publish and apply pending extracted data first
    const event = new CustomEvent("darkfox:before-publish", { cancelable: true });
    const notCancelled = window.dispatchEvent(event);
    if (!notCancelled) {
      return;
    }

    setPublishing(true);
    try {
      const res = await fetch("/api/owner/publish", { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        if (data.slug && data.snapshot) {
          try {
            localStorage.setItem(
              `darkfox_published_${data.slug}`,
              JSON.stringify(data.snapshot)
            );
          } catch {}
        }
        setPublishedToast(true);
        setClientPublished(true);
        setClientDirty(false);
        setTimeout(() => setPublishedToast(false), 3000);
        router.refresh();
      }
    } finally {
      setPublishing(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const navContent = (
    <div className="flex flex-col h-full">
      <div className="h-16 px-4 border-b border-zinc-200 flex items-center justify-between">
        {!collapsed && (
          <Link href="/dashboard">
            <DarkfoxLogo size="sm" subtitle="Restaurant" />
          </Link>
        )}
        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          className="hidden lg:inline-flex p-1.5 rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 cursor-pointer"
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? (
            <PanelLeftOpen className="w-4 h-4" />
          ) : (
            <PanelLeftClose className="w-4 h-4" />
          )}
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-zinc-500 hover:bg-zinc-100"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {!collapsed && (
        <div className="px-4 py-3 border-b border-zinc-100 bg-zinc-50/70">
          <p className="text-xs font-semibold text-zinc-900 truncate">
            {restaurantName}
          </p>
          <div className="mt-1 flex items-center gap-1.5">
            <Badge variant={planCode === "pro" ? "pro" : "outline"}>
              {planCode === "pro" ? "PRO PLAN" : "FREE PLAN"}
            </Badge>
            <Badge variant={clientPublished ? "success" : "warning"}>
              {clientPublished ? "Live" : "Draft"}
            </Badge>
          </div>
        </div>
      )}

      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-0.5">
        {NAV_ITEMS.map((item) => {
          const active = item.exact
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-zinc-900 text-white"
                  : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
              )}
              title={collapsed ? item.label : undefined}
            >
              <item.icon className="w-4 h-4 shrink-0" />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      <div className="p-2.5 border-t border-zinc-200">
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-zinc-600 hover:bg-red-50 hover:text-red-700 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-zinc-50 flex">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden lg:flex flex-col border-r border-zinc-200 bg-white transition-all duration-200 shrink-0 no-print",
          collapsed ? "w-[68px]" : "w-64"
        )}
      >
        {navContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-zinc-950/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] bg-white border-r border-zinc-200 z-10">
            {navContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 border-b border-zinc-200 bg-white/95 backdrop-blur px-4 sm:px-6 flex items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-zinc-600 hover:bg-zinc-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-zinc-900 truncate">
                {restaurantName}
              </p>
              <p className="text-xs text-zinc-500 truncate">
                /m/{slug}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {publishedToast && (
              <span className="hidden sm:inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Published!
              </span>
            )}
            <Link
              href={`/m/${slug}`}
              target="_blank"
              className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white text-xs sm:text-sm font-medium text-zinc-700 hover:bg-zinc-50"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Preview Menu</span>
            </Link>
            <Button
              size="md"
              onClick={handlePublish}
              disabled={publishing}
              className={cn(
                clientDirty && "bg-amber-600 hover:bg-amber-700"
              )}
            >
              <Rocket className="w-3.5 h-3.5" />
              <span>
                {publishing
                  ? "Publishing..."
                  : clientDirty
                  ? "Publish Changes"
                  : "Publish Menu"}
              </span>
            </Button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
