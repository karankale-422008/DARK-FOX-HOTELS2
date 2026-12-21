"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DarkfoxLogo } from "@/components/brand/DarkfoxLogo";
import { Button } from "@/components/ui/button";
import { ShieldCheck } from "lucide-react";

export default function PlatformAdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(
    e?: React.FormEvent,
    override?: { email: string; password: string }
  ) {
    if (e) e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(override || { email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid administrator credentials");
        setLoading(false);
        return;
      }
      router.push("/platform-admin/dashboard");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col justify-center py-12 px-4 sm:px-6">
      <div className="mx-auto w-full max-w-md">
        <div className="flex justify-center mb-8">
          <Link href="/">
            <DarkfoxLogo size="lg" variant="light" subtitle="Platform Super Admin" />
          </Link>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6 sm:p-8 shadow-xl">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 text-[11px] font-medium text-amber-400 mb-3">
            <ShieldCheck className="w-3.5 h-3.5" />
            Internal Company Portal
          </div>
          <h1 className="text-xl font-semibold text-white">
            Super Admin Sign In
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Restricted access for DARKFOX.IN operations and tenant governance.
          </p>

          {error && (
            <div className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
              {error}
            </div>
          )}

          <form onSubmit={(e) => handleLogin(e)} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Admin Email
              </label>
              <input
                type="email"
                required
                placeholder="admin@darkfox.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-10 rounded-lg border border-zinc-700 bg-zinc-950 px-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-10 rounded-lg border border-zinc-700 bg-zinc-950 px-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full h-10 bg-amber-600 hover:bg-amber-500 text-white"
            >
              {loading ? "Authenticating..." : "Sign In to Platform Admin"}
            </Button>
          </form>

          <div className="mt-6 pt-5 border-t border-zinc-800">
            <p className="text-[11px] font-medium text-zinc-400 mb-2">
              Development-Only Demo Admin Account
            </p>
            <button
              type="button"
              onClick={() => {
                setEmail("admin@darkfox.in");
                setPassword("DarkfoxAdmin!2026");
                handleLogin(undefined, {
                  email: "admin@darkfox.in",
                  password: "DarkfoxAdmin!2026",
                });
              }}
              className="w-full text-left rounded-lg border border-zinc-800 bg-zinc-950 hover:bg-zinc-800 px-3 py-2 text-xs text-zinc-300 transition-colors cursor-pointer flex items-center justify-between"
            >
              <span>Fill &amp; Sign In (Super Admin)</span>
              <span className="text-zinc-500">admin@darkfox.in</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
