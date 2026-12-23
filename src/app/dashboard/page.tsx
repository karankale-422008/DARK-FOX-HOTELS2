"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  Eye,
  QrCode,
  Globe,
  TrendingUp,
  ArrowUpRight,
  Sparkles,
  UtensilsCrossed,
} from "lucide-react";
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
import { formatINR } from "@/lib/utils";

interface OverviewData {
  restaurant: {
    name: string;
    slug: string;
    is_published: boolean;
    has_unpublished_changes: boolean;
    published_at: string | null;
  };
  planCode: "free" | "pro";
  metrics: {
    totalVisitors: number;
    todaysVisitors: number;
    totalQrVisits: number;
    itemCount: number;
    categoryCount: number;
    hasDemoData: boolean;
  };
  dailyAnalytics: Array<{
    day: string;
    total_visits: number;
    unique_visitors: number;
    qr_visits: number;
  }>;
  topItems: Array<{
    id: string;
    name: string;
    price_inr: number;
    view_count: number;
    is_demo: boolean;
  }>;
  recentActivity: Array<{
    id: string;
    action: string;
    created_at: string;
  }>;
}

export default function DashboardOverviewPage() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [range, setRange] = useState<7 | 30>(7);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/owner/overview")
      .then((r) => r.json())
      .then((d: OverviewData) => {
        try {
          const cached = localStorage.getItem(
            `darkfox_published_${d.restaurant.slug}`
          );
          if (cached && (!d.restaurant.is_published || d.metrics.itemCount === 0)) {
            const snap = JSON.parse(cached) as {
              items?: unknown[];
              categories?: unknown[];
            };
            d = {
              ...d,
              restaurant: {
                ...d.restaurant,
                is_published: true,
                has_unpublished_changes: false,
              },
              metrics: {
                ...d.metrics,
                itemCount: snap.items?.length ?? d.metrics.itemCount,
                categoryCount: snap.categories?.length ?? d.metrics.categoryCount,
              },
            };
          }
        } catch {}
        setData(d);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 w-48 bg-zinc-200 rounded" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-28 bg-zinc-200 rounded-xl" />
          ))}
        </div>
        <div className="h-72 bg-zinc-200 rounded-xl" />
      </div>
    );
  }

  const chartData = data.dailyAnalytics.slice(-range).map((d) => ({
    ...d,
    label: d.day.slice(5),
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
            Dashboard Overview
          </h1>
          <p className="text-sm text-zinc-500 mt-0.5">
            Monitor menu traffic, QR scans, and publishing status for {data.restaurant.name}.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {data.metrics.hasDemoData && (
            <Badge variant="warning">Includes Sample Demo Analytics</Badge>
          )}
          <Link
            href="/dashboard/menu?tab=upload"
            className="h-9 px-3.5 inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white text-xs font-medium text-zinc-800 hover:bg-zinc-50"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            Upload Menu Photo
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription>Total Visitors (30d)</CardDescription>
            <Users className="w-4 h-4 text-zinc-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold text-zinc-900">
              {data.metrics.totalVisitors.toLocaleString("en-IN")}
            </div>
            <p className="text-xs text-zinc-500 mt-1">
              {data.metrics.itemCount} items across {data.metrics.categoryCount} categories
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription>Today&apos;s Visitors</CardDescription>
            <Eye className="w-4 h-4 text-zinc-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold text-zinc-900">
              {data.metrics.todaysVisitors.toLocaleString("en-IN")}
            </div>
            <p className="text-xs text-emerald-600 mt-1 inline-flex items-center gap-1">
              <TrendingUp className="w-3 h-3" />
              Live session tracking active
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription>Total QR Visits</CardDescription>
            <QrCode className="w-4 h-4 text-zinc-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold text-zinc-900">
              {data.metrics.totalQrVisits.toLocaleString("en-IN")}
            </div>
            <Link
              href="/dashboard/qr-code"
              className="text-xs text-zinc-600 hover:text-zinc-900 mt-1 inline-flex items-center gap-0.5"
            >
              Download QR Poster <ArrowUpRight className="w-3 h-3" />
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription>Menu Status</CardDescription>
            <Globe className="w-4 h-4 text-zinc-400" />
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Badge variant={data.restaurant.is_published ? "success" : "warning"}>
                {data.restaurant.is_published ? "Published" : "Unpublished Draft"}
              </Badge>
            </div>
            <p className="text-xs text-zinc-500 mt-2">
              {data.restaurant.has_unpublished_changes
                ? "Unpublished edits waiting"
                : "Public menu is up to date"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Visitor Chart + Top Items */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Visitor Traffic</CardTitle>
              <CardDescription>
                Daily total visits vs. QR-attributed scans
              </CardDescription>
            </div>
            <div className="inline-flex rounded-lg border border-zinc-200 p-0.5 bg-zinc-50">
              <button
                type="button"
                onClick={() => setRange(7)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                  range === 7
                    ? "bg-white text-zinc-900 shadow-xs"
                    : "text-zinc-500 hover:text-zinc-900"
                }`}
              >
                7 Days
              </button>
              <button
                type="button"
                onClick={() => setRange(30)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                  range === 30
                    ? "bg-white text-zinc-900 shadow-xs"
                    : "text-zinc-500 hover:text-zinc-900"
                }`}
              >
                30 Days
              </button>
            </div>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f5" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#71717a" }} />
                <YAxis tick={{ fontSize: 11, fill: "#71717a" }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="total_visits"
                  name="Total Visits"
                  stroke="#18181b"
                  fill="#18181b"
                  fillOpacity={0.08}
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="qr_visits"
                  name="QR Visits"
                  stroke="#d97706"
                  fill="#d97706"
                  fillOpacity={0.1}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Most Viewed Dishes</CardTitle>
            <CardDescription>Top performing menu items</CardDescription>
          </CardHeader>
          <CardContent>
            {data.topItems.length === 0 ? (
              <div className="py-8 text-center text-xs text-zinc-500">
                <UtensilsCrossed className="w-6 h-6 mx-auto mb-2 text-zinc-300" />
                Publish your menu and share your QR code to see popular items.
              </div>
            ) : (
              <div className="space-y-3">
                {data.topItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between border-b border-zinc-100 pb-2.5 last:border-0 last:pb-0"
                  >
                    <div className="min-w-0 pr-3">
                      <p className="text-sm font-medium text-zinc-900 truncate">
                        {item.name}
                      </p>
                      <p className="text-xs text-zinc-500">
                        {formatINR(item.price_inr)}
                      </p>
                    </div>
                    <Badge variant="outline">{item.view_count} views</Badge>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-5 pt-4 border-t border-zinc-100">
              <p className="text-xs font-semibold text-zinc-700 mb-2">
                Recent Menu Activity
              </p>
              {data.recentActivity.length === 0 ? (
                <p className="text-xs text-zinc-400">No recent edits yet.</p>
              ) : (
                <ul className="space-y-1.5">
                  {data.recentActivity.slice(0, 4).map((act) => (
                    <li
                      key={act.id}
                      className="text-xs text-zinc-500 flex items-center justify-between"
                    >
                      <span className="truncate">{act.action}</span>
                      <span className="text-[11px] text-zinc-400 shrink-0 ml-2">
                        {new Date(act.created_at).toLocaleDateString("en-IN")}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
