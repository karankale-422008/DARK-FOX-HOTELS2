"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CheckCircle2 } from "lucide-react";

export default function OwnerSettingsPage() {
  const router = useRouter();
  const [planCode, setPlanCode] = useState<"free" | "pro">("free");
  const [showUnavailable, setShowUnavailable] = useState(true);
  const [slug, setSlug] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/owner/profile")
      .then((r) => r.json())
      .then((d) => {
        if (d.subscription) setPlanCode(d.subscription.plan_code);
        if (d.settings) setShowUnavailable(d.settings.show_unavailable_items);
        if (d.restaurant) setSlug(d.restaurant.slug);
      });
  }, []);

  async function switchPlan(nextPlan: "free" | "pro") {
    setSaving(true);
    await fetch("/api/owner/subscription", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plan_code: nextPlan }),
    });
    setPlanCode(nextPlan);
    setSaving(false);
    router.refresh();
  }

  async function toggleUnavailable() {
    const nextVal = !showUnavailable;
    setShowUnavailable(nextVal);
    await fetch("/api/owner/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ settings: { show_unavailable_items: nextVal } }),
    });
    router.refresh();
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
          Settings &amp; Plan
        </h1>
        <p className="text-sm text-zinc-500 mt-0.5">
          Manage menu display preferences and your DARKFOX.IN subscription tier.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Public Menu Preferences</CardTitle>
          <CardDescription>Permanent menu slug: /m/{slug}</CardDescription>
        </CardHeader>
        <CardContent>
          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-zinc-900">
                Show &ldquo;Sold Out&rdquo; items on public menu
              </p>
              <p className="text-xs text-zinc-500">
                When enabled, unavailable dishes remain visible with an Unavailable badge.
              </p>
            </div>
            <input
              type="checkbox"
              checked={showUnavailable}
              onChange={toggleUnavailable}
              className="h-4 w-4 rounded border-zinc-300"
            />
          </label>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Subscription Plan (Prototype Entitlement Switcher)</CardTitle>
            <CardDescription>
              Switch between Free and Pro to test gated analytics features.
            </CardDescription>
          </div>
          <Badge variant={planCode === "pro" ? "pro" : "outline"}>
            Current: {planCode.toUpperCase()}
          </Badge>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-zinc-200 p-4 flex flex-col justify-between">
            <div>
              <h3 className="text-base font-semibold text-zinc-900">Starter Free</h3>
              <p className="text-xl font-semibold mt-1">₹0 <span className="text-xs font-normal text-zinc-500">/ month</span></p>
              <ul className="mt-3 space-y-1.5 text-xs text-zinc-600">
                <li className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Total &amp; Today&apos;s Visits</li>
                <li className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Daily Visitor Graph</li>
                <li className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Permanent QR Code &amp; Poster</li>
              </ul>
            </div>
            <Button
              variant={planCode === "free" ? "secondary" : "outline"}
              className="mt-4"
              disabled={planCode === "free" || saving}
              onClick={() => switchPlan("free")}
            >
              {planCode === "free" ? "Active Plan" : "Switch to Free"}
            </Button>
          </div>

          <div className="rounded-xl border-2 border-zinc-900 p-4 flex flex-col justify-between bg-zinc-50/50">
            <div>
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-zinc-900">Darkfox Pro</h3>
                <Badge variant="pro">RECOMMENDED</Badge>
              </div>
              <p className="text-xl font-semibold mt-1">₹999 <span className="text-xs font-normal text-zinc-500">/ month</span></p>
              <ul className="mt-3 space-y-1.5 text-xs text-zinc-600">
                <li className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Everything in Free</li>
                <li className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Unique Visitors &amp; Device Breakdown</li>
                <li className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Most Viewed Items &amp; Categories</li>
              </ul>
            </div>
            <Button
              className="mt-4"
              disabled={planCode === "pro" || saving}
              onClick={() => switchPlan("pro")}
            >
              {planCode === "pro" ? "Active Plan" : "Upgrade to Pro"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
