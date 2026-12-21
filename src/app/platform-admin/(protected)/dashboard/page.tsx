"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Store,
  CheckCircle2,
  Ban,
  Users,
  QrCode,
  CreditCard,
  ArrowUpRight,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface AdminOverview {
  metrics: {
    totalRestaurants: number;
    activeRestaurants: number;
    suspendedRestaurants: number;
    totalMenuVisitors: number;
    totalQrVisits: number;
    freeSubscriptions: number;
    proSubscriptions: number;
  };
  platformDaily: Array<{ day: string; total_visits: number; qr_visits: number }>;
  registrationsOverTime: Array<{ day: string; count: number }>;
  subscriptionDistribution: Array<{ name: string; value: number }>;
  topRestaurants: Array<{
    id: string;
    name: string;
    slug: string;
    city: string;
    status: string;
    plan: string;
    totalVisits: number;
    qrVisits: number;
  }>;
}

const COLORS = ["#71717a", "#d97706"];

export default function AdminOverviewPage() {
  const [data, setData] = useState<AdminOverview | null>(null);

  useEffect(() => {
    fetch("/api/admin/overview")
      .then((r) => r.json())
      .then((d) => setData(d));
  }, []);

  if (!data) {
    return <div className="py-12 text-sm text-zinc-500">Loading platform metrics...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
            Company Overview
          </h1>
          <p className="text-sm text-zinc-500 mt-0.5">
            Platform-wide restaurant registrations, QR traffic, and subscription mix.
          </p>
        </div>
        <Link
          href="/platform-admin/restaurants"
          className="h-9 px-3.5 inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 text-white text-xs font-medium hover:bg-zinc-800"
        >
          Manage Restaurants <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription>Total Restaurants</CardDescription>
            <Store className="w-4 h-4 text-zinc-400" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{data.metrics.totalRestaurants}</p>
            <div className="mt-1 flex items-center gap-2 text-xs">
              <span className="text-emerald-700 inline-flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> {data.metrics.activeRestaurants} active
              </span>
              <span className="text-red-600 inline-flex items-center gap-1">
                <Ban className="w-3 h-3" /> {data.metrics.suspendedRestaurants} suspended
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription>Platform Menu Visitors</CardDescription>
            <Users className="w-4 h-4 text-zinc-400" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">
              {data.metrics.totalMenuVisitors.toLocaleString("en-IN")}
            </p>
            <p className="text-xs text-zinc-500 mt-1">Across all active menus</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription>Total QR-Attributed Visits</CardDescription>
            <QrCode className="w-4 h-4 text-zinc-400" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">
              {data.metrics.totalQrVisits.toLocaleString("en-IN")}
            </p>
            <p className="text-xs text-zinc-500 mt-1">
              {data.metrics.totalMenuVisitors > 0
                ? Math.round(
                    (data.metrics.totalQrVisits / data.metrics.totalMenuVisitors) * 100
                  )
                : 0}
              % of all traffic
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription>Subscriptions</CardDescription>
            <CreditCard className="w-4 h-4 text-zinc-400" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">
              {data.metrics.proSubscriptions} Pro / {data.metrics.freeSubscriptions} Free
            </p>
            <p className="text-xs text-zinc-500 mt-1">Active tenant plans</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Platform-Wide Visitor Statistics (30 Days)</CardTitle>
            <CardDescription>Aggregated menu views and QR scans</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={data.platformDaily.map((d) => ({ ...d, label: d.day.slice(5) }))}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f5" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#71717a" }} />
                <YAxis tick={{ fontSize: 11, fill: "#71717a" }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="total_visits"
                  name="Total Visitors"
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
                  fillOpacity={0.12}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Subscription Distribution</CardTitle>
            <CardDescription>Free vs. Pro tenants</CardDescription>
          </CardHeader>
          <CardContent className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.subscriptionDistribution}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={45}
                  outerRadius={75}
                >
                  {data.subscriptionDistribution.map((_, idx) => (
                    <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex justify-center gap-4 text-xs mt-1">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-zinc-500" />
                Free ({data.metrics.freeSubscriptions})
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-600" />
                Pro ({data.metrics.proSubscriptions})
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Registrations over time + Top Restaurants */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Restaurant Registrations Over Time</CardTitle>
          </CardHeader>
          <CardContent className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.registrationsOverTime}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f5" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#71717a" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#71717a" }} />
                <Tooltip />
                <Bar dataKey="count" name="Registrations" fill="#18181b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top Restaurants by Traffic</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.topRestaurants.slice(0, 5).map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between border-b border-zinc-100 pb-2.5 last:border-0"
              >
                <div>
                  <Link
                    href={`/platform-admin/restaurants/${r.id}`}
                    className="text-sm font-semibold text-zinc-900 hover:underline"
                  >
                    {r.name}
                  </Link>
                  <p className="text-xs text-zinc-500">
                    {r.city || "India"} • {r.qrVisits} QR visits
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={r.plan === "pro" ? "pro" : "outline"}>
                    {r.plan.toUpperCase()}
                  </Badge>
                  <span className="text-sm font-semibold">
                    {r.totalVisits.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
