"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus,
  Search,
  Sparkles,
  FolderKanban,
  Trash2,
  Pencil,
  ArrowUp,
  ArrowDown,
  ImagePlus,
  Check,
  X,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatINR } from "@/lib/utils";
import type { MenuCategory, MenuItem } from "@/lib/types";

export default function MenuManagementPage() {
  const router = useRouter();
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    description: "",
    price_inr: "",
    category_id: "",
    image_url: "",
    is_veg: true,
    is_available: true,
  });

  async function loadMenu() {
    setLoading(true);
    const res = await fetch("/api/owner/menu");
    const data = await res.json();
    setCategories(data.categories || []);
    setItems(data.items || []);
    setLoading(false);
  }

  useEffect(() => {
    loadMenu();
  }, []);

  function openCreateModal() {
    setEditingItem(null);
    setForm({
      name: "",
      description: "",
      price_inr: "",
      category_id: categories[0]?.id || "",
      image_url: "",
      is_veg: true,
      is_available: true,
    });
    setModalOpen(true);
  }

  function openEditModal(item: MenuItem) {
    setEditingItem(item);
    setForm({
      name: item.name,
      description: item.description,
      price_inr: String(item.price_inr),
      category_id: item.category_id,
      image_url: item.image_url,
      is_veg: item.is_veg,
      is_available: item.is_available,
    });
    setModalOpen(true);
  }

  async function handleImageFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      alert("Please choose an image under 2 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setForm((prev) => ({ ...prev, image_url: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        price_inr: Number(form.price_inr),
      };
      const res = editingItem
        ? await fetch(`/api/owner/menu/${editingItem.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          })
        : await fetch("/api/owner/menu", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
      if (res.ok) {
        setModalOpen(false);
        await loadMenu();
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  async function toggleAvailability(item: MenuItem) {
    await fetch(`/api/owner/menu/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_available: !item.is_available }),
    });
    await loadMenu();
    router.refresh();
  }

  async function moveItem(item: MenuItem, direction: -1 | 1) {
    const sameCat = items.filter((i) => i.category_id === item.category_id);
    const idx = sameCat.findIndex((i) => i.id === item.id);
    const swap = sameCat[idx + direction];
    if (!swap) return;

    await Promise.all([
      fetch(`/api/owner/menu/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ display_order: swap.display_order }),
      }),
      fetch(`/api/owner/menu/${swap.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ display_order: item.display_order }),
      }),
    ]);
    await loadMenu();
  }

  async function deleteItem(item: MenuItem) {
    if (!confirm(`Delete "${item.name}" from your draft menu?`)) return;
    await fetch(`/api/owner/menu/${item.id}`, { method: "DELETE" });
    await loadMenu();
    router.refresh();
  }

  const filteredItems = items.filter((i) => {
    const matchesSearch =
      !search.trim() ||
      i.name.toLowerCase().includes(search.toLowerCase()) ||
      i.description.toLowerCase().includes(search.toLowerCase());
    const matchesCat =
      selectedCategory === "all" || i.category_id === selectedCategory;
    return matchesSearch && matchesCat;
  });

  const catNameMap = new Map(categories.map((c) => [c.id, c.name]));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
            Menu Management
          </h1>
          <p className="text-sm text-zinc-500 mt-0.5">
            Edits are saved to your draft menu. Click &ldquo;Publish Changes&rdquo; in the top bar when ready.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/dashboard/menu/categories"
            className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white text-xs font-medium text-zinc-700 hover:bg-zinc-50"
          >
            <FolderKanban className="w-3.5 h-3.5" />
            Categories
          </Link>
          <Link
            href="/dashboard/menu/upload"
            className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white text-xs font-medium text-zinc-700 hover:bg-zinc-50"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            AI Photo Upload
          </Link>
          <Button onClick={openCreateModal} disabled={categories.length === 0}>
            <Plus className="w-4 h-4" />
            Add Dish
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search dishes by name or description..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-9 pl-9 pr-3 rounded-lg border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
            />
          </div>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="h-9 rounded-lg border border-zinc-200 px-3 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-zinc-900"
          >
            <option value="all">All Categories ({items.length})</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </CardContent>
      </Card>

      {/* Items List */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle>Draft Menu Items ({filteredItems.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="py-8 text-center text-sm text-zinc-500">Loading menu...</p>
          ) : filteredItems.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm text-zinc-500">No menu items found.</p>
              <Button className="mt-3" onClick={openCreateModal}>
                <Plus className="w-4 h-4" />
                Add your first dish
              </Button>
            </div>
          ) : (
            <div className="divide-y divide-zinc-100">
              {filteredItems.map((item) => (
                <div
                  key={item.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    {item.image_url ? (
                      <img
                        src={item.image_url}
                        alt={item.name}
                        className="w-16 h-16 rounded-lg object-cover border border-zinc-200 shrink-0"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-lg bg-zinc-100 border border-zinc-200 flex items-center justify-center text-zinc-400 shrink-0">
                        <ImagePlus className="w-5 h-5" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`w-3.5 h-3.5 rounded-xs border flex items-center justify-center shrink-0 ${
                            item.is_veg
                              ? "border-emerald-600"
                              : "border-red-600"
                          }`}
                          title={item.is_veg ? "Vegetarian" : "Non-Vegetarian"}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              item.is_veg ? "bg-emerald-600" : "bg-red-600"
                            }`}
                          />
                        </span>
                        <h3 className="text-sm font-semibold text-zinc-900 truncate">
                          {item.name}
                        </h3>
                        <Badge variant="outline">
                          {catNameMap.get(item.category_id) || "Uncategorized"}
                        </Badge>
                        {!item.is_available && (
                          <Badge variant="danger">Unavailable</Badge>
                        )}
                      </div>
                      {item.description && (
                        <p className="text-xs text-zinc-500 mt-1 line-clamp-2">
                          {item.description}
                        </p>
                      )}
                      <p className="text-sm font-semibold text-zinc-900 mt-1">
                        {formatINR(item.price_inr)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                    <button
                      type="button"
                      onClick={() => toggleAvailability(item)}
                      className={`h-8 px-2.5 rounded-lg border text-xs font-medium cursor-pointer ${
                        item.is_available
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : "border-zinc-200 bg-zinc-50 text-zinc-600"
                      }`}
                    >
                      {item.is_available ? "Available" : "Sold Out"}
                    </button>
                    <button
                      type="button"
                      onClick={() => moveItem(item, -1)}
                      className="p-1.5 rounded-lg border border-zinc-200 text-zinc-500 hover:bg-zinc-50 cursor-pointer"
                      title="Move up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveItem(item, 1)}
                      className="p-1.5 rounded-lg border border-zinc-200 text-zinc-500 hover:bg-zinc-50 cursor-pointer"
                      title="Move down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      className="p-1.5 rounded-lg border border-zinc-200 text-zinc-600 hover:bg-zinc-50 cursor-pointer"
                      title="Edit item"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteItem(item)}
                      className="p-1.5 rounded-lg border border-zinc-200 text-red-600 hover:bg-red-50 cursor-pointer"
                      title="Delete item"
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

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white border border-zinc-200 shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-zinc-100 flex items-center justify-between">
              <h2 className="text-base font-semibold text-zinc-900">
                {editingItem ? "Edit Menu Item" : "Add New Dish"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg text-zinc-400 hover:text-zinc-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Dish Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Paneer Tikka Angara"
                  className="w-full h-9 rounded-lg border border-zinc-200 px-3 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Category *
                  </label>
                  <select
                    required
                    value={form.category_id}
                    onChange={(e) =>
                      setForm({ ...form, category_id: e.target.value })
                    }
                    className="w-full h-9 rounded-lg border border-zinc-200 px-3 text-sm bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Price (₹ INR) *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={form.price_inr}
                    onChange={(e) =>
                      setForm({ ...form, price_inr: e.target.value })
                    }
                    placeholder="340"
                    className="w-full h-9 rounded-lg border border-zinc-200 px-3 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  placeholder="Ingredients, preparation style, or tasting notes"
                  className="w-full rounded-lg border border-zinc-200 p-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Food Photograph (URL or Upload)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={form.image_url}
                    onChange={(e) =>
                      setForm({ ...form, image_url: e.target.value })
                    }
                    placeholder="https://... or upload a photo"
                    className="flex-1 h-9 rounded-lg border border-zinc-200 px-3 text-sm"
                  />
                  <label className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 text-xs font-medium text-zinc-700 cursor-pointer">
                    <ImagePlus className="w-3.5 h-3.5" />
                    Upload
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleImageFile}
                      className="hidden"
                    />
                  </label>
                </div>
                {form.image_url && (
                  <img
                    src={form.image_url}
                    alt="Preview"
                    className="mt-2 h-24 w-36 object-cover rounded-lg border border-zinc-200"
                  />
                )}
              </div>

              <div className="flex items-center gap-6 pt-1">
                <label className="inline-flex items-center gap-2 text-sm text-zinc-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.is_veg}
                    onChange={(e) =>
                      setForm({ ...form, is_veg: e.target.checked })
                    }
                    className="rounded border-zinc-300"
                  />
                  Vegetarian
                </label>
                <label className="inline-flex items-center gap-2 text-sm text-zinc-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.is_available}
                    onChange={(e) =>
                      setForm({ ...form, is_available: e.target.checked })
                    }
                    className="rounded border-zinc-300"
                  />
                  Currently Available
                </label>
              </div>

              <div className="pt-3 border-t border-zinc-100 flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={saving}>
                  <Check className="w-4 h-4" />
                  {saving ? "Saving..." : "Save to Draft"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
