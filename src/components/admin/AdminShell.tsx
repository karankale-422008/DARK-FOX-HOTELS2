"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Store,
  BarChart3,
  CreditCard,
  Users,
  ScrollText,
  Settings,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { DarkfoxLogo } from "@/components/brand/DarkfoxLogo";
import { cn } from "@/lib/utils";

interface AdminShellProps {
  adminEmail: string;
  adminName: string;
  children: React.ReactNode;
}

const ADMIN_NAV = [
  { href: "/platform-admin/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/platform-admin/restaurants", label: "Restaurants", icon: Store },
  { href: "/platform-admin/ai-requests", label: "AI Requests", icon: Sparkles },
  { href: "/platform-admin/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/platform-admin/subscriptions", label: "Subscriptions", icon: CreditCard },
  { href: "/platform-admin/users", label: "Users", icon: Users },
  { href: "/platform-admin/activity", label: "Activity Logs", icon: ScrollText },
  { href: "/platform-admin/settings", label: "Settings", icon: Settings },
];

export function AdminShell({ adminEmail, adminName, children }: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleLogout() {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.push("/platform-admin/login");
    router.refresh();
  }

  const sidebar = (
    <div className="flex flex-col h-full bg-zinc-950 text-zinc-100">
      <div className="h-16 px-4 border-b border-zinc-800 flex items-center justify-between">
        <Link href="/platform-admin/dashboard">
          <DarkfoxLogo size="sm" variant="light" subtitle="Super Admin" />
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-zinc-400 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="px-4 py-3 border-b border-zinc-800/80 bg-zinc-900/50">
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-amber-400">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Company Control Plane</span>
        </div>
        <p className="text-xs text-zinc-300 truncate mt-1">{adminName}</p>
        <p className="text-[11px] text-zinc-500 truncate">{adminEmail}</p>
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-0.5">
        {ADMIN_NAV.map((item) => {
          const active =
            pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-amber-600 text-white"
                  : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100"
              )}
            >
              <item.icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-2.5 border-t border-zinc-800">
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-zinc-400 hover:bg-red-950/50 hover:text-red-300 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-zinc-100 flex">
      <aside className="hidden lg:flex w-64 flex-col shrink-0 border-r border-zinc-800">
        {sidebar}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] z-10">{sidebar}</aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 border-b border-zinc-200 bg-white px-4 sm:px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-zinc-600 hover:bg-zinc-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm font-semibold text-zinc-900">
              DARKFOX.IN Platform Operations
            </span>
          </div>
          <span className="text-xs font-medium text-zinc-500">
            Tenant Isolation Enforced
          </span>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
