"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Lock, Users, Eye, QrCode, Smartphone } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface AnalyticsResponse {
  planCode: "free" | "pro";
  hasDemoData: boolean;
  summary: {
    totalVisits: number;
    todaysVisits: number;
    totalQrVisits: number;
  };
  dailyAnalytics: Array<{
    day: string;
    total_visits: number;
    unique_visitors: number;
    qr_visits: number;
  }>;
  proFeaturesLocked: boolean;
  proAnalytics: null | {
    estimatedUniqueVisitors: number;
    topItems: Array<{ id: string; name: string; category: string; views: number }>;
    popularCategories: Array<{ name: string; views: number }>;
    deviceBreakdown: Array<{ name: string; value: number }>;
    trafficSources: Array<{ name: string; value: number }>;
  };
}

const PIE_COLORS = ["#18181b", "#d97706", "#71717a"];

export default function OwnerAnalyticsPage() {
  const [data, setData] = useState<AnalyticsResponse | null>(null);

  useEffect(() => {
    fetch("/api/owner/analytics")
      .then((r) => r.json())
      .then((d) => setData(d));
  }, []);

  if (!data) {
    return <div className="py-12 text-sm text-zinc-500">Loading analytics...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
            Visitor Analytics
          </h1>
          <p className="text-sm text-zinc-500 mt-0.5">
            Privacy-respecting session tracking for your public QR menu.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {data.hasDemoData && (
            <Badge variant="warning">Contains Sample Demo Data</Badge>
          )}
          <Badge variant={data.planCode === "pro" ? "pro" : "outline"}>
            {data.planCode.toUpperCase()} PLAN
          </Badge>
        </div>
      </div>

      {/* Free Tier Metrics */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription>Total Visits (30d)</CardDescription>
            <Users className="w-4 h-4 text-zinc-400" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{data.summary.totalVisits.toLocaleString("en-IN")}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription>Today&apos;s Visits</CardDescription>
            <Eye className="w-4 h-4 text-zinc-400" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{data.summary.todaysVisits.toLocaleString("en-IN")}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription>QR-Attributed Visits</CardDescription>
            <QrCode className="w-4 h-4 text-zinc-400" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{data.summary.totalQrVisits.toLocaleString("en-IN")}</p>
          </CardContent>
        </Card>
      </div>

      {/* Daily Visitor Graph */}
      <Card>
        <CardHeader>
          <CardTitle>Daily Visitor Graph (Last 30 Days)</CardTitle>
          <CardDescription>Available on all Free &amp; Pro plans</CardDescription>
        </CardHeader>
        <CardContent className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data.dailyAnalytics.map((d) => ({
                ...d,
                label: d.day.slice(5),
              }))}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f5" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#71717a" }} />
              <YAxis tick={{ fontSize: 11, fill: "#71717a" }} />
              <Tooltip />
              <Bar dataKey="total_visits" name="Total Visits" fill="#18181b" radius={[4, 4, 0, 0]} />
              <Bar dataKey="qr_visits" name="QR Visits" fill="#d97706" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Pro Entitlement Section */}
      {data.proFeaturesLocked || !data.proAnalytics ? (
        <Card className="border-dashed border-zinc-300 bg-zinc-50/70">
          <CardContent className="py-10 text-center max-w-md mx-auto">
            <div className="w-10 h-10 rounded-xl bg-zinc-900 text-amber-400 flex items-center justify-center mx-auto mb-3">
              <Lock className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-zinc-900">
              Pro Analytics Locked on Free Plan
            </h3>
            <p className="text-xs text-zinc-600 mt-1.5">
              Upgrade to Darkfox Pro to unlock Estimated Unique Visitors, Most Viewed Dishes, Popular Categories, Device Breakdown, and Traffic Sources.
            </p>
            <Link
              href="/dashboard/settings"
              className="mt-4 inline-flex h-9 px-4 items-center rounded-lg bg-zinc-900 text-white text-xs font-medium hover:bg-zinc-800"
            >
              Switch to Pro in Settings
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Most Viewed Dishes (Pro)</CardTitle>
              <CardDescription>
                Estimated unique visitors (30d):{" "}
                <strong>{data.proAnalytics.estimatedUniqueVisitors.toLocaleString("en-IN")}</strong>
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {data.proAnalytics.topItems.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between border-b border-zinc-100 pb-2 last:border-0"
                >
                  <div>
                    <p className="text-sm font-medium text-zinc-900">{item.name}</p>
                    <p className="text-xs text-zinc-500">{item.category}</p>
                  </div>
                  <Badge variant="outline">{item.views} views</Badge>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Device &amp; Traffic Sources (Pro)</CardTitle>
                <CardDescription>Guest device distribution</CardDescription>
              </div>
              <Smartphone className="w-4 h-4 text-zinc-400" />
            </CardHeader>
            <CardContent className="grid sm:grid-cols-2 gap-4 items-center">
              <div className="h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.proAnalytics.deviceBreakdown}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={35}
                      outerRadius={62}
                    >
                      {data.proAnalytics.deviceBreakdown.map((_, idx) => (
                        <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-zinc-700">Traffic Sources</p>
                {data.proAnalytics.trafficSources.map((src) => (
                  <div key={src.name} className="flex items-center justify-between text-xs">
                    <span className="text-zinc-600">{src.name}</span>
                    <span className="font-semibold text-zinc-900">{src.value}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
