"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Sparkles, Wand2, ScanText, Search, Layers } from "lucide-react";
import { Card, CardContent, CardHeader, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { AiUsageLog } from "@/lib/types";

interface AiRequestsPayload {
  summary: {
    totalRequests: number;
    designRequests: number;
    ocrRequests: number;
    totalUnits: number;
  };
  items: AiUsageLog[];
}

export default function AdminAiRequestsPage() {
  const [data, setData] = useState<AiRequestsPayload | null>(null);
  const [feature, setFeature] = useState("all");
  const [q, setQ] = useState("");

  const load = useCallback(async () => {
    const params = new URLSearchParams({ feature, q });
    const res = await fetch(`/api/admin/ai-requests?${params.toString()}`);
    if (res.ok) {
      setData(await res.json());
    }
  }, [feature, q]);

  useEffect(() => {
    load();
  }, [load]);

  if (!data) {
    return <div className="py-12 text-sm text-zinc-500">Loading AI usage requests...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
          AI Feature Requests &amp; Usage
        </h1>
        <p className="text-sm text-zinc-500 mt-0.5">
          Real-time log of all AI Menu Design and AI Menu Card OCR requests made by restaurants.
        </p>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription>Total AI Requests</CardDescription>
            <Sparkles className="w-4 h-4 text-zinc-400" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{data.summary.totalRequests}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription>AI Menu Design</CardDescription>
            <Wand2 className="w-4 h-4 text-amber-600" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{data.summary.designRequests}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription>AI Menu OCR Scans</CardDescription>
            <ScanText className="w-4 h-4 text-zinc-400" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{data.summary.ocrRequests}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription>Total Units / Items</CardDescription>
            <Layers className="w-4 h-4 text-zinc-400" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{data.summary.totalUnits}</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by restaurant, owner email, or prompt..."
              className="w-full h-9 pl-9 pr-3 rounded-lg border border-zinc-200 text-sm"
            />
          </div>
          <select
            value={feature}
            onChange={(e) => setFeature(e.target.value)}
            className="h-9 rounded-lg border border-zinc-200 px-3 text-sm bg-white"
          >
            <option value="all">All AI Features</option>
            <option value="ai_menu_studio">AI Menu &amp; Theme Studio</option>
            <option value="ai_menu_design">AI Menu Design</option>
            <option value="ai_menu_ocr">AI Menu OCR</option>
          </select>
        </CardContent>
      </Card>

      {/* Requests Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                <th className="py-3 px-4">Restaurant &amp; Owner</th>
                <th className="py-3 px-4">Feature</th>
                <th className="py-3 px-4">Prompt / Input</th>
                <th className="py-3 px-4">Output Summary</th>
                <th className="py-3 px-4">Provider</th>
                <th className="py-3 px-4">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 bg-white">
              {data.items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-xs text-zinc-500">
                    No AI requests match your filter.
                  </td>
                </tr>
              ) : (
                data.items.map((log) => (
                  <tr key={log.id} className="hover:bg-zinc-50/70 align-top">
                    <td className="py-3 px-4">
                      <Link
                        href={`/platform-admin/restaurants/${log.restaurant_id}`}
                        className="font-semibold text-zinc-900 hover:underline block"
                      >
                        {log.restaurant_name}
                      </Link>
                      <span className="text-xs text-zinc-500">{log.user_email}</span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <Badge
                        variant={
                          log.feature === "ai_menu_studio" ||
                          log.feature === "ai_menu_design"
                            ? "pro"
                            : "outline"
                        }
                      >
                        {log.feature === "ai_menu_studio"
                          ? "AI Menu Studio"
                          : log.feature === "ai_menu_design"
                          ? "AI Menu Design"
                          : "AI Menu OCR"}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-xs text-zinc-700 max-w-xs">
                      {log.prompt_or_input}
                    </td>
                    <td className="py-3 px-4 text-xs text-zinc-600 max-w-xs">
                      {log.output_summary}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <Badge
                        variant={log.provider === "demo" ? "warning" : "success"}
                      >
                        {log.provider.toUpperCase()}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-xs text-zinc-500 whitespace-nowrap">
                      {new Date(log.created_at).toLocaleString("en-IN")}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
