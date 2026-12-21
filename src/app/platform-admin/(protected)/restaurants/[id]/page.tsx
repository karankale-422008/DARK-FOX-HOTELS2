"use client";

import React, { useEffect, useState, use } from "react";
import Link from "next/link";
import { ExternalLink, Ban, CheckCircle2, ArrowLeft } from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate, formatINR } from "@/lib/utils";
import type {
  Restaurant,
  RestaurantSettings,
  Subscription,
  MenuCategory,
  MenuItem,
  DailyAnalytics,
  AuditLog,
} from "@/lib/types";

interface RestaurantDetailPayload {
  restaurant: Restaurant;
  owner: {
    id: string;
    full_name: string;
    email: string;
    phone: string;
    created_at: string;
  } | null;
  settings: RestaurantSettings;
  subscription: Subscription;
  categories: MenuCategory[];
  items: MenuItem[];
  dailyAnalytics: DailyAnalytics[];
  activity: AuditLog[];
}

type TabKey = "overview" | "profile" | "menu" | "analytics" | "subscription" | "activity";

export default function AdminRestaurantDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [data, setData] = useState<RestaurantDetailPayload | null>(null);
  const [tab, setTab] = useState<TabKey>("overview");

  async function load() {
    const res = await fetch(`/api/admin/restaurants/${id}`);
    if (res.ok) {
      setData(await res.json());
    }
  }

  useEffect(() => {
    load();
  }, [id]);

  async function toggleSuspend() {
    if (!data) return;
    const nextStatus =
      data.restaurant.status === "active" ? "suspended" : "active";
    await fetch(`/api/admin/restaurants/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    await load();
  }

  async function changePlan(planCode: "free" | "pro") {
    await fetch(`/api/admin/restaurants/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plan_code: planCode }),
    });
    await load();
  }

  if (!data) {
    return <div className="py-12 text-sm text-zinc-500">Loading restaurant details...</div>;
  }

  const totalVisits = data.dailyAnalytics.reduce((s, d) => s + d.total_visits, 0);
  const qrVisits = data.dailyAnalytics.reduce((s, d) => s + d.qr_visits, 0);

  const tabs: Array<{ key: TabKey; label: string }> = [
    { key: "overview", label: "Overview" },
    { key: "profile", label: "Restaurant Profile" },
    { key: "menu", label: `Menu (${data.items.length})` },
    { key: "analytics", label: "Analytics" },
    { key: "subscription", label: "Subscription" },
    { key: "activity", label: "Activity" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href="/platform-admin/restaurants"
            className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 hover:text-zinc-900 mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Restaurants
          </Link>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl font-semibold text-zinc-900">
              {data.restaurant.name}
            </h1>
            <Badge
              variant={
                data.restaurant.status === "active" ? "success" : "danger"
              }
            >
              {data.restaurant.status}
            </Badge>
            <Badge variant={data.subscription?.plan_code === "pro" ? "pro" : "outline"}>
              {data.subscription?.plan_code.toUpperCase()}
            </Badge>
          </div>
          <p className="text-xs text-zinc-500 mt-1 font-mono">
            ID: {data.restaurant.id} • /m/{data.restaurant.slug}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <a
            href={`/m/${data.restaurant.slug}`}
            target="_blank"
            rel="noreferrer"
            className="h-9 px-3.5 inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white text-xs font-medium text-zinc-800 hover:bg-zinc-50"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Open Customer Menu
          </a>
          <Button
            variant={data.restaurant.status === "active" ? "danger" : "primary"}
            onClick={toggleSuspend}
          >
            {data.restaurant.status === "active" ? (
              <>
                <Ban className="w-4 h-4" /> Suspend Account
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" /> Reactivate Account
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-zinc-200 flex gap-1 overflow-x-auto">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap cursor-pointer transition-colors ${
              tab === t.key
                ? "border-zinc-900 text-zinc-900"
                : "border-transparent text-zinc-500 hover:text-zinc-900"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Total Visitors (30d)</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-semibold">{totalVisits.toLocaleString("en-IN")}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>QR-Attributed Visits</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-semibold">{qrVisits.toLocaleString("en-IN")}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Published Status</CardDescription>
            </CardHeader>
            <CardContent>
              <Badge variant={data.restaurant.is_published ? "success" : "warning"}>
                {data.restaurant.is_published ? "Published" : "Draft Only"}
              </Badge>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Selected Theme</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm font-semibold capitalize">
                {data.settings?.theme === "indian"
                  ? "Traditional Indian Style"
                  : "Cafe Style"}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "profile" && (
        <Card>
          <CardHeader>
            <CardTitle>Restaurant &amp; Owner Profile</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2 text-sm">
            <div>
              <p className="text-xs text-zinc-500">Owner Name</p>
              <p className="font-medium">{data.owner?.full_name || "—"}</p>
            </div>
            <div>
              <p className="text-xs text-zinc-500">Owner Email</p>
              <p className="font-medium">{data.owner?.email || "—"}</p>
            </div>
            <div>
              <p className="text-xs text-zinc-500">Phone</p>
              <p className="font-medium">{data.restaurant.phone || "—"}</p>
            </div>
            <div>
              <p className="text-xs text-zinc-500">Registered On</p>
              <p className="font-medium">{formatDate(data.restaurant.created_at)}</p>
            </div>
            <div className="sm:col-span-2">
              <p className="text-xs text-zinc-500">Address</p>
              <p className="font-medium">
                {[data.restaurant.address, data.restaurant.city, data.restaurant.state]
                  .filter(Boolean)
                  .join(", ") || "—"}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {tab === "menu" && (
        <Card>
          <CardHeader>
            <CardTitle>Menu Items ({data.items.length})</CardTitle>
            <CardDescription>
              {data.categories.length} categories configured
            </CardDescription>
          </CardHeader>
          <CardContent className="divide-y divide-zinc-100">
            {data.items.map((item) => (
              <div key={item.id} className="py-2.5 flex items-center justify-between text-sm">
                <div>
                  <p className="font-medium text-zinc-900">{item.name}</p>
                  <p className="text-xs text-zinc-500">{item.description}</p>
                </div>
                <span className="font-semibold">{formatINR(item.price_inr)}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {tab === "analytics" && (
        <Card>
          <CardHeader>
            <CardTitle>30-Day Visitor Trend</CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={data.dailyAnalytics.map((d) => ({ ...d, label: d.day.slice(5) }))}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f5" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="total_visits"
                  name="Total Visits"
                  stroke="#18181b"
                  fill="#18181b"
                  fillOpacity={0.08}
                />
                <Area
                  type="monotone"
                  dataKey="qr_visits"
                  name="QR Visits"
                  stroke="#d97706"
                  fill="#d97706"
                  fillOpacity={0.12}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {tab === "subscription" && (
        <Card>
          <CardHeader>
            <CardTitle>Subscription Management</CardTitle>
            <CardDescription>
              Current plan: <strong>{data.subscription?.plan_code.toUpperCase()}</strong>
            </CardDescription>
          </CardHeader>
          <CardContent className="flex gap-3">
            <Button
              variant={data.subscription?.plan_code === "free" ? "secondary" : "outline"}
              onClick={() => changePlan("free")}
            >
              Set Free Plan
            </Button>
            <Button
              variant={data.subscription?.plan_code === "pro" ? "primary" : "outline"}
              onClick={() => changePlan("pro")}
            >
              Set Pro Plan
            </Button>
          </CardContent>
        </Card>
      )}

      {tab === "activity" && (
        <Card>
          <CardHeader>
            <CardTitle>Audit &amp; Activity Log</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {data.activity.length === 0 ? (
              <p className="text-xs text-zinc-500">No activity recorded yet.</p>
            ) : (
              data.activity.map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between text-xs border-b border-zinc-100 pb-2"
                >
                  <div>
                    <span className="font-semibold text-zinc-900">{log.action}</span>
                    <span className="text-zinc-500 ml-2">by {log.actor_email}</span>
                  </div>
                  <span className="text-zinc-400">
                    {new Date(log.created_at).toLocaleString("en-IN")}
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
