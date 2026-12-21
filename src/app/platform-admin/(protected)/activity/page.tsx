"use client";

import React, { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { AuditLog } from "@/lib/types";

export default function AdminActivityLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);

  useEffect(() => {
    fetch("/api/admin/audit-logs")
      .then((r) => r.json())
      .then((d) => setLogs(d.auditLogs || []));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
          Platform Activity &amp; Audit Logs
        </h1>
        <p className="text-sm text-zinc-500 mt-0.5">
          Immutable log of administrative actions, account suspensions, and publishing events.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Events ({logs.length})</CardTitle>
          <CardDescription>Newest events appear first</CardDescription>
        </CardHeader>
        <CardContent className="divide-y divide-zinc-100">
          {logs.map((log) => (
            <div
              key={log.id}
              className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
            >
              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant={log.actor_type === "admin" ? "pro" : "outline"}>
                  {log.actor_type}
                </Badge>
                <span className="font-semibold text-zinc-900">{log.action}</span>
                <span className="text-zinc-500">by {log.actor_email}</span>
              </div>
              <span className="text-zinc-400">
                {new Date(log.created_at).toLocaleString("en-IN")}
              </span>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
