"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface AdminAnalytics {
  metrics: {
    totalMenuVisitors: number;
    totalQrVisits: number;
    totalRestaurants: number;
  };
  platformDaily: Array<{ day: string; total_visits: number; qr_visits: number }>;
  topRestaurants: Array<{
    id: string;
    name: string;
    city: string;
    plan: string;
    totalVisits: number;
    qrVisits: number;
  }>;
}

export default function AdminPlatformAnalyticsPage() {
  const [data, setData] = useState<AdminAnalytics | null>(null);

  useEffect(() => {
    fetch("/api/admin/overview")
      .then((r) => r.json())
      .then((d) => setData(d));
  }, []);

  if (!data) {
    return <div className="py-12 text-sm text-zinc-500">Loading analytics...</div>;
  }

  const todayVisits = data.platformDaily[data.platformDaily.length - 1]?.total_visits || 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
          Platform Analytics
        </h1>
        <p className="text-sm text-zinc-500 mt-0.5">
          Daily, monthly, and QR-attributed traffic across all DARKFOX.IN restaurants.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Visitors (30d)</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">
              {data.metrics.totalMenuVisitors.toLocaleString("en-IN")}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Today&apos;s Platform Visitors</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{todayVisits.toLocaleString("en-IN")}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>QR-Attributed Traffic</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">
              {data.metrics.totalQrVisits.toLocaleString("en-IN")}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Daily Platform Traffic vs QR Scans</CardTitle>
        </CardHeader>
        <CardContent className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data.platformDaily.map((d) => ({ ...d, label: d.day.slice(5) }))}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f5" />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="total_visits" name="Total Visitors" fill="#18181b" radius={[4, 4, 0, 0]} />
              <Bar dataKey="qr_visits" name="QR Scans" fill="#d97706" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Top Restaurants by Traffic</CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-zinc-100">
          {data.topRestaurants.map((r) => (
            <div key={r.id} className="py-3 flex items-center justify-between text-sm">
              <div>
                <Link
                  href={`/platform-admin/restaurants/${r.id}`}
                  className="font-semibold text-zinc-900 hover:underline"
                >
                  {r.name}
                </Link>
                <p className="text-xs text-zinc-500">{r.city || "India"}</p>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant={r.plan === "pro" ? "pro" : "outline"}>
                  {r.plan.toUpperCase()}
                </Badge>
                <span className="text-xs text-zinc-500">{r.qrVisits} QR</span>
                <span className="font-semibold">{r.totalVisits.toLocaleString("en-IN")}</span>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
