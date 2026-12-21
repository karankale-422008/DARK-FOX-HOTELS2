"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";

interface OwnerUserRow {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  created_at: string;
  restaurantName: string;
  restaurantId: string;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<OwnerUserRow[]>([]);

  useEffect(() => {
    fetch("/api/admin/audit-logs")
      .then((r) => r.json())
      .then((d) => setUsers(d.users || []));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
          Registered Restaurant Owners
        </h1>
        <p className="text-sm text-zinc-500 mt-0.5">
          Directory of all restaurant owner accounts on DARKFOX.IN.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Owner Accounts ({users.length})</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-zinc-200 text-xs font-semibold text-zinc-500 uppercase">
                <th className="py-2.5 pr-4">Name</th>
                <th className="py-2.5 pr-4">Email</th>
                <th className="py-2.5 pr-4">Phone</th>
                <th className="py-2.5 pr-4">Restaurant</th>
                <th className="py-2.5">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 pr-4 font-medium text-zinc-900">{u.full_name}</td>
                  <td className="py-3 pr-4 text-zinc-600 text-xs">{u.email}</td>
                  <td className="py-3 pr-4 text-zinc-600 text-xs">{u.phone || "—"}</td>
                  <td className="py-3 pr-4">
                    {u.restaurantId ? (
                      <Link
                        href={`/platform-admin/restaurants/${u.restaurantId}`}
                        className="text-xs font-medium text-zinc-900 hover:underline"
                      >
                        {u.restaurantName}
                      </Link>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="py-3 text-xs text-zinc-500">
                    {formatDate(u.created_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
