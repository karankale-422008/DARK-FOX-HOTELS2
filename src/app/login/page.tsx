"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DarkfoxLogo } from "@/components/brand/DarkfoxLogo";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";

const DEMO_ACCOUNTS = [
  {
    label: "Cafe Blue (Pro • Cafe Theme)",
    email: "cafeblue@darkfox.in",
    password: "Demo@1234",
  },
  {
    label: "Royal Dhaba (Free • Indian Theme)",
    email: "royaldhaba@darkfox.in",
    password: "Demo@1234",
  },
  {
    label: "Urban Coffee (Pro • Cafe Theme)",
    email: "urbancoffee@darkfox.in",
    password: "Demo@1234",
  },
];

export default function OwnerLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submitLogin(e?: React.FormEvent, override?: { email: string; password: string }) {
    if (e) e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(override || { email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid credentials");
        setLoading(false);
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-zinc-50 flex flex-col justify-center py-12 px-4 sm:px-6">
      <div className="mx-auto w-full max-w-md">
        <div className="flex justify-center mb-8">
          <Link href="/">
            <DarkfoxLogo size="lg" subtitle="Restaurant Portal" />
          </Link>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-6 sm:p-8 shadow-sm">
          <h1 className="text-xl font-semibold text-zinc-900">
            Restaurant Owner Sign In
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Manage your menu, banners, themes, QR codes, and guest analytics.
          </p>

          {error && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={(e) => submitLogin(e)} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                placeholder="owner@restaurant.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-10 rounded-lg border border-zinc-200 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-10 rounded-lg border border-zinc-200 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
              />
            </div>

            <Button type="submit" disabled={loading} className="w-full h-10">
              {loading ? "Signing in..." : "Sign In"}
              {!loading && <ArrowRight className="w-4 h-4" />}
            </Button>
          </form>

          {/* Demo quick-fill helper */}
          <div className="mt-6 pt-5 border-t border-zinc-100">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-2.5">
              Demo Restaurant Accounts (1-Click Sign In)
            </p>
            <div className="space-y-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword(acc.password);
                    submitLogin(undefined, { email: acc.email, password: acc.password });
                  }}
                  className="w-full text-left rounded-lg border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 px-3 py-2 text-xs transition-colors cursor-pointer flex items-center justify-between"
                >
                  <span className="font-medium text-zinc-800">{acc.label}</span>
                  <span className="text-zinc-500">{acc.email}</span>
                </button>
              ))}
            </div>
          </div>

          <p className="mt-6 text-center text-xs text-zinc-500">
            New to Darkfox?{" "}
            <Link href="/signup" className="font-medium text-zinc-900 hover:underline">
              Register your restaurant
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
