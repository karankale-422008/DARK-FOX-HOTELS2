"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, ArrowUp, ArrowDown } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { MenuCategory } from "@/lib/types";

export default function CategoriesPage() {
  const router = useRouter();
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/owner/categories");
    const data = await res.json();
    setCategories(data.categories || []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    await fetch("/api/owner/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, description }),
    });
    setName("");
    setDescription("");
    await load();
    router.refresh();
  }

  async function toggleActive(cat: MenuCategory) {
    await fetch(`/api/owner/categories/${cat.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !cat.is_active }),
    });
    await load();
    router.refresh();
  }

  async function moveCat(cat: MenuCategory, dir: -1 | 1) {
    const idx = categories.findIndex((c) => c.id === cat.id);
    const swap = categories[idx + dir];
    if (!swap) return;
    await Promise.all([
      fetch(`/api/owner/categories/${cat.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ display_order: swap.display_order }),
      }),
      fetch(`/api/owner/categories/${swap.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ display_order: cat.display_order }),
      }),
    ]);
    await load();
  }

  async function handleDelete(cat: MenuCategory) {
    if (!confirm(`Delete category "${cat.name}" and its items?`)) return;
    await fetch(`/api/owner/categories/${cat.id}`, { method: "DELETE" });
    await load();
    router.refresh();
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
          Menu Categories
        </h1>
        <p className="text-sm text-zinc-500 mt-0.5">
          Create custom sections like Starters, Main Course, Indian Breads, or Espresso.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Add Category</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAdd} className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              required
              placeholder="Category name (e.g. Tandoori Starters)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="flex-1 h-9 rounded-lg border border-zinc-200 px-3 text-sm"
            />
            <input
              type="text"
              placeholder="Short subtitle (optional)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="flex-1 h-9 rounded-lg border border-zinc-200 px-3 text-sm"
            />
            <Button type="submit">
              <Plus className="w-4 h-4" />
              Add Category
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Your Categories ({categories.length})</CardTitle>
          <CardDescription>
            Order here controls how sections appear on your public menu.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-zinc-500 py-6">Loading...</p>
          ) : (
            <div className="divide-y divide-zinc-100">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className="py-3 flex items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-zinc-900">
                        {cat.name}
                      </span>
                      <Badge variant={cat.is_active ? "success" : "outline"}>
                        {cat.is_active ? "Visible" : "Hidden"}
                      </Badge>
                    </div>
                    {cat.description && (
                      <p className="text-xs text-zinc-500 mt-0.5">
                        {cat.description}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggleActive(cat)}
                      className="h-8 px-2.5 rounded-lg border border-zinc-200 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                    >
                      {cat.is_active ? "Hide" : "Show"}
                    </button>
                    <button
                      type="button"
                      onClick={() => moveCat(cat, -1)}
                      className="p-1.5 rounded-lg border border-zinc-200 text-zinc-500 hover:bg-zinc-50 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveCat(cat, 1)}
                      className="p-1.5 rounded-lg border border-zinc-200 text-zinc-500 hover:bg-zinc-50 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(cat)}
                      className="p-1.5 rounded-lg border border-zinc-200 text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
