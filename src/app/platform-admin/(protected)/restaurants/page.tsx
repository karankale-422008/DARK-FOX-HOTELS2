"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Search, ExternalLink, Eye, Ban, CheckCircle2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";

interface RestaurantRow {
  id: string;
  name: string;
  slug: string;
  city: string;
  ownerName: string;
  ownerEmail: string;
  createdAt: string;
  status: "active" | "suspended";
  isPublished: boolean;
  theme: string;
  planCode: "free" | "pro";
  totalVisitors: number;
}

export default function AdminRestaurantsPage() {
  const [items, setItems] = useState<RestaurantRow[]>([]);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [planFilter, setPlanFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const load = useCallback(async () => {
    const params = new URLSearchParams({
      q,
      status: statusFilter,
      plan: planFilter,
      page: String(page),
      pageSize: "10",
    });
    const res = await fetch(`/api/admin/restaurants?${params.toString()}`);
    const data = await res.json();
    setItems(data.items || []);
    setTotalPages(data.totalPages || 1);
    setTotal(data.total || 0);
  }, [q, statusFilter, planFilter, page]);

  useEffect(() => {
    load();
  }, [load]);

  async function toggleStatus(row: RestaurantRow) {
    const nextStatus = row.status === "active" ? "suspended" : "active";
    if (
      !confirm(
        `${nextStatus === "suspended" ? "Suspend" : "Reactivate"} "${row.name}"?`
      )
    ) {
      return;
    }
    await fetch(`/api/admin/restaurants/${row.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    await load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
          Restaurant Management
        </h1>
        <p className="text-sm text-zinc-500 mt-0.5">
          Search, inspect, and govern all {total} registered restaurants on DARKFOX.IN.
        </p>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={q}
              onChange={(e) => {
                setPage(1);
                setQ(e.target.value);
              }}
              placeholder="Search by restaurant name, owner email, slug, or ID..."
              className="w-full h-9 pl-9 pr-3 rounded-lg border border-zinc-200 text-sm"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value);
            }}
            className="h-9 rounded-lg border border-zinc-200 px-3 text-sm bg-white"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </select>
          <select
            value={planFilter}
            onChange={(e) => {
              setPage(1);
              setPlanFilter(e.target.value);
            }}
            className="h-9 rounded-lg border border-zinc-200 px-3 text-sm bg-white"
          >
            <option value="all">All Plans</option>
            <option value="pro">Pro Plan</option>
            <option value="free">Free Plan</option>
          </select>
        </CardContent>
      </Card>

      {/* Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                <th className="py-3 px-4">Restaurant</th>
                <th className="py-3 px-4">Owner Email</th>
                <th className="py-3 px-4">Registered</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Plan</th>
                <th className="py-3 px-4">Visitors</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 bg-white">
              {items.map((r) => (
                <tr key={r.id} className="hover:bg-zinc-50/70">
                  <td className="py-3 px-4">
                    <Link
                      href={`/platform-admin/restaurants/${r.id}`}
                      className="font-semibold text-zinc-900 hover:underline block"
                    >
                      {r.name}
                    </Link>
                    <span className="text-[11px] font-mono text-zinc-400">
                      {r.id.slice(0, 8)}... • /m/{r.slug}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-xs text-zinc-600">
                    {r.ownerEmail}
                  </td>
                  <td className="py-3 px-4 text-xs text-zinc-500 whitespace-nowrap">
                    {formatDate(r.createdAt)}
                  </td>
                  <td className="py-3 px-4">
                    <Badge variant={r.status === "active" ? "success" : "danger"}>
                      {r.status}
                    </Badge>
                  </td>
                  <td className="py-3 px-4">
                    <Badge variant={r.planCode === "pro" ? "pro" : "outline"}>
                      {r.planCode.toUpperCase()}
                    </Badge>
                  </td>
                  <td className="py-3 px-4 font-medium text-zinc-900">
                    {r.totalVisitors.toLocaleString("en-IN")}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-end gap-1.5">
                      <Link
                        href={`/platform-admin/restaurants/${r.id}`}
                        className="p-1.5 rounded-lg border border-zinc-200 text-zinc-600 hover:bg-zinc-100"
                        title="View details & analytics"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </Link>
                      <Link
                        href={`/m/${r.slug}`}
                        target="_blank"
                        className="p-1.5 rounded-lg border border-zinc-200 text-zinc-600 hover:bg-zinc-100"
                        title="Open public menu"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => toggleStatus(r)}
                        className={`p-1.5 rounded-lg border cursor-pointer ${
                          r.status === "active"
                            ? "border-red-200 text-red-600 hover:bg-red-50"
                            : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                        }`}
                        title={
                          r.status === "active"
                            ? "Suspend account"
                            : "Reactivate account"
                        }
                      >
                        {r.status === "active" ? (
                          <Ban className="w-3.5 h-3.5" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-4 py-3 border-t border-zinc-200 bg-zinc-50 flex items-center justify-between text-xs text-zinc-500">
          <span>
            Page {page} of {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-3 py-1 rounded border border-zinc-200 bg-white disabled:opacity-50 cursor-pointer"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1 rounded border border-zinc-200 bg-white disabled:opacity-50 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      </Card>
    </div>
  );
}
