"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface RestaurantRow {
  id: string;
  name: string;
  ownerEmail: string;
  planCode: "free" | "pro";
  status: string;
}

export default function AdminSubscriptionsPage() {
  const [rows, setRows] = useState<RestaurantRow[]>([]);

  async function load() {
    const res = await fetch("/api/admin/restaurants?pageSize=50");
    const data = await res.json();
    setRows(data.items || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function updatePlan(id: string, planCode: "free" | "pro") {
    await fetch(`/api/admin/restaurants/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plan_code: planCode }),
    });
    await load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
          Subscriptions &amp; Plans
        </h1>
        <p className="text-sm text-zinc-500 mt-0.5">
          Manage Free (₹0/mo) and Darkfox Pro (₹999/mo) entitlements across tenants.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Tenant Subscriptions ({rows.length})</CardTitle>
          <CardDescription>All plan changes are recorded in Audit Logs.</CardDescription>
        </CardHeader>
        <CardContent className="divide-y divide-zinc-100">
          {rows.map((r) => (
            <div
              key={r.id}
              className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <Link
                  href={`/platform-admin/restaurants/${r.id}`}
                  className="text-sm font-semibold text-zinc-900 hover:underline"
                >
                  {r.name}
                </Link>
                <p className="text-xs text-zinc-500">{r.ownerEmail}</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={r.planCode === "pro" ? "pro" : "outline"}>
                  {r.planCode.toUpperCase()}
                </Badge>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={r.planCode === "free"}
                  onClick={() => updatePlan(r.id, "free")}
                >
                  Set Free
                </Button>
                <Button
                  size="sm"
                  disabled={r.planCode === "pro"}
                  onClick={() => updatePlan(r.id, "pro")}
                >
                  Set Pro
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
