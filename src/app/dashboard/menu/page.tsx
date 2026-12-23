"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Search,
  Sparkles,
  Trash2,
  Pencil,
  ArrowUp,
  ArrowDown,
  ImagePlus,
  Check,
  X,
  UploadCloud,
  Wand2,
  CheckCircle2,
  AlertCircle,
  Palette,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatINR } from "@/lib/utils";
import type {
  ExtractedMenuItemDraft,
  MenuCategory,
  MenuItem,
  ThemeType,
} from "@/lib/types";

type MenuTab = "dishes" | "categories" | "upload";

interface UploadedPhoto {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  dataUrl: string;
}

interface StudioDesign {
  theme: ThemeType;
  primary_color: string;
  secondary_color: string;
  description: string;
  banner: {
    title: string;
    subtitle: string;
    promo_text: string;
  };
  rationale: string;
}

export default function MenuManagementPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<MenuTab>("dishes");

  // Dishes & Categories state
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

  // Categories form state
  const [catName, setCatName] = useState("");
  const [catDescription, setCatDescription] = useState("");

  // AI Menu Upload state
  const [photos, setPhotos] = useState<UploadedPhoto[]>([]);
  const [styleNote, setStyleNote] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [applying, setApplying] = useState(false);
  const [aiError, setAiError] = useState("");
  const [aiWarning, setAiWarning] = useState("");
  const [provider, setProvider] = useState<"openrouter" | "demo">("demo");
  const [restaurantInfo, setRestaurantInfo] = useState<Record<string, string>>({});
  const [design, setDesign] = useState<StudioDesign | null>(null);
  const [extractedItems, setExtractedItems] = useState<ExtractedMenuItemDraft[]>([]);
  const [appliedMsg, setAppliedMsg] = useState("");
  const [publishedSlug, setPublishedSlug] = useState("");
  const [replaceExisting, setReplaceExisting] = useState(false);

  const loadMenu = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/owner/menu");
    const data = await res.json();
    setCategories(data.categories || []);
    setItems(data.items || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadMenu();
    const tabParam = new URLSearchParams(window.location.search).get("tab");
    if (tabParam === "categories" || tabParam === "upload" || tabParam === "dishes") {
      setActiveTab(tabParam);
    }
  }, [loadMenu]);

  // --- Dish handlers ---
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

  async function handleDishImageFile(e: React.ChangeEvent<HTMLInputElement>) {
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

  async function handleSaveDish(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, price_inr: Number(form.price_inr) };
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

  // --- Category handlers ---
  async function handleAddCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!catName.trim()) return;
    await fetch("/api/owner/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: catName, description: catDescription }),
    });
    setCatName("");
    setCatDescription("");
    await loadMenu();
    router.refresh();
  }

  async function toggleCategoryActive(cat: MenuCategory) {
    await fetch(`/api/owner/categories/${cat.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !cat.is_active }),
    });
    await loadMenu();
    router.refresh();
  }

  async function moveCategory(cat: MenuCategory, dir: -1 | 1) {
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
    await loadMenu();
  }

  async function deleteCategory(cat: MenuCategory) {
    if (!confirm(`Delete category "${cat.name}" and its items?`)) return;
    await fetch(`/api/owner/categories/${cat.id}`, { method: "DELETE" });
    await loadMenu();
    router.refresh();
  }

  // --- AI Menu Upload handlers ---
  function compressImage(file: File): Promise<{ dataUrl: string; size: number }> {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const maxDim = 1600;
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx?.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
          const approxBytes = Math.round((dataUrl.length * 3) / 4);
          resolve({ dataUrl, size: approxBytes });
        };
        img.src = reader.result as string;
      };
      reader.readAsDataURL(file);
    });
  }

  async function handleAiFiles(e: React.ChangeEvent<HTMLInputElement>) {
    setAiError("");
    const files = Array.from(e.target.files || []);
    for (const file of files) {
      if (file.size > 15 * 1024 * 1024) {
        setAiError(`"${file.name}" exceeds 15 MB.`);
        continue;
      }
      const { dataUrl, size } = await compressImage(file);
      setPhotos((prev) => [
        ...prev.slice(0, 5),
        {
          id: `${file.name}-${Date.now()}-${Math.random()}`,
          name: file.name,
          mimeType: "image/jpeg",
          size,
          dataUrl,
        },
      ]);
    }
  }

  async function runAnalyze() {
    if (photos.length === 0) return;
    setAnalyzing(true);
    setAiError("");
    setAiWarning("");
    setAppliedMsg("");
    try {
      const res = await fetch("/api/owner/ai-studio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          images: photos.map((p) => ({
            name: p.name,
            mimeType: p.mimeType,
            size: p.size,
            dataUrl: p.dataUrl,
          })),
          styleNote,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiError(data.error || "Analysis failed");
        return;
      }
      setProvider(data.provider || "demo");
      setAiWarning(data.providerWarning || "");
      setRestaurantInfo(data.restaurant_info || {});
      setDesign(data.design || null);
      setExtractedItems(data.items || []);
    } catch {
      setAiError("Network error while analyzing menu card.");
    } finally {
      setAnalyzing(false);
    }
  }

  function updateExtractedItem(idx: number, patch: Partial<ExtractedMenuItemDraft>) {
    setExtractedItems((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, ...patch } : item))
    );
  }

  function removeExtractedItem(idx: number) {
    setExtractedItems((prev) => prev.filter((_, i) => i !== idx));
  }

  const applyAll = useCallback(
    async (publishNow: boolean) => {
      if (!design || extractedItems.length === 0) return;
      setApplying(true);
      setAiError("");
      try {
        const res = await fetch("/api/owner/ai-studio/apply", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            publishNow,
            replaceExistingItems: replaceExisting,
            restaurant_info: restaurantInfo,
            design: {
              theme: design.theme,
              primary_color: design.primary_color,
              secondary_color: design.secondary_color,
              description: design.description,
              banner: design.banner,
            },
            items: extractedItems,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setAiError(data.error || "Failed to apply menu changes");
          return;
        }
        setPublishedSlug(data.published ? data.slug || "" : "");
        if (data.published && data.slug && data.snapshot) {
          try {
            localStorage.setItem(
              `darkfox_published_${data.slug}`,
              JSON.stringify(data.snapshot)
            );
          } catch {}
        }
        setAppliedMsg(
          data.published
            ? `Published ${
                design.theme === "indian" ? "Traditional Indian" : "Cafe Style"
              } website with ${data.importedCount} extracted menu items!`
            : `Saved ${data.importedCount} menu items and theme to your draft.`
        );
        setDesign(null);
        setExtractedItems([]);
        await loadMenu();
        router.refresh();
      } catch {
        setAiError("Network error while applying changes.");
      } finally {
        setApplying(false);
      }
    },
    [design, extractedItems, replaceExisting, restaurantInfo, loadMenu, router]
  );

  useEffect(() => {
    function onBeforePublish(e: Event) {
      if (design && extractedItems.length > 0) {
        e.preventDefault();
        applyAll(true);
      }
    }
    window.addEventListener("darkfox:before-publish", onBeforePublish);
    return () =>
      window.removeEventListener("darkfox:before-publish", onBeforePublish);
  }, [design, extractedItems.length, applyAll]);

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
      {/* Header + Unified Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
            Menu Management
          </h1>
          <p className="text-sm text-zinc-500 mt-0.5">
            Manage dishes, categories, and upload menu card photos in one place.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {activeTab !== "upload" && (
            <Button
              variant="outline"
              onClick={() => setActiveTab("upload")}
            >
              <Sparkles className="w-4 h-4 text-amber-600" />
              Upload Menu Photo
            </Button>
          )}
          <Button onClick={openCreateModal} disabled={categories.length === 0}>
            <Plus className="w-4 h-4" />
            Add Dish
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-zinc-200 flex gap-1 overflow-x-auto">
        {[
          { key: "dishes" as MenuTab, label: `Dishes (${items.length})` },
          { key: "categories" as MenuTab, label: `Categories (${categories.length})` },
          { key: "upload" as MenuTab, label: "Upload Menu Photo (AI)" },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setActiveTab(t.key)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap cursor-pointer transition-colors ${
              activeTab === t.key
                ? "border-zinc-900 text-zinc-900"
                : "border-transparent text-zinc-500 hover:text-zinc-900"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: DISHES */}
      {activeTab === "dishes" && (
        <div className="space-y-4">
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
                  <div className="mt-3 flex justify-center gap-2">
                    <Button onClick={openCreateModal}>
                      <Plus className="w-4 h-4" />
                      Add Dish
                    </Button>
                    <Button variant="outline" onClick={() => setActiveTab("upload")}>
                      <Sparkles className="w-4 h-4 text-amber-600" />
                      Upload Menu Photo
                    </Button>
                  </div>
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
                            referrerPolicy="no-referrer"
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
                                item.is_veg ? "border-emerald-600" : "border-red-600"
                              }`}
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
        </div>
      )}

      {/* TAB 2: CATEGORIES */}
      {activeTab === "categories" && (
        <div className="space-y-6 max-w-4xl">
          <Card>
            <CardHeader>
              <CardTitle>Add Category</CardTitle>
              <CardDescription>
                Create sections like Starters, Main Course, Indian Breads, or Beverages.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAddCategory} className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  required
                  placeholder="Category name (e.g. Tandoori Starters)"
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  className="flex-1 h-9 rounded-lg border border-zinc-200 px-3 text-sm"
                />
                <input
                  type="text"
                  placeholder="Short subtitle (optional)"
                  value={catDescription}
                  onChange={(e) => setCatDescription(e.target.value)}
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
                        onClick={() => toggleCategoryActive(cat)}
                        className="h-8 px-2.5 rounded-lg border border-zinc-200 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                      >
                        {cat.is_active ? "Hide" : "Show"}
                      </button>
                      <button
                        type="button"
                        onClick={() => moveCategory(cat, -1)}
                        className="p-1.5 rounded-lg border border-zinc-200 text-zinc-500 hover:bg-zinc-50 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveCategory(cat, 1)}
                        className="p-1.5 rounded-lg border border-zinc-200 text-zinc-500 hover:bg-zinc-50 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteCategory(cat)}
                        className="p-1.5 rounded-lg border border-zinc-200 text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 3: UPLOAD MENU PHOTO (AI EXTRACTION & THEME MATCH) */}
      {activeTab === "upload" && (
        <div className="space-y-6">
          {aiError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {aiError}
            </div>
          )}

          {aiWarning && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>
                <strong>OpenRouter Notice:</strong> {aiWarning} — showing Demo Mode preview instead.
              </span>
            </div>
          )}

          {appliedMsg && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800 flex flex-wrap items-center justify-between gap-3">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                {appliedMsg}
              </span>
              <div className="flex items-center gap-2">
                {publishedSlug && (
                  <a
                    href={`/m/${publishedSlug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="h-8 px-3 inline-flex items-center rounded-lg bg-emerald-700 text-white text-xs font-medium hover:bg-emerald-800"
                  >
                    Open Live Website →
                  </a>
                )}
                <Button size="sm" variant="outline" onClick={() => setActiveTab("dishes")}>
                  View Dishes
                </Button>
              </div>
            </div>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Upload Physical Menu Card Photograph(s)</CardTitle>
              <CardDescription>
                AI extracts dish names, ₹ prices, descriptions, food images, and matches your website theme automatically.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-zinc-200 bg-zinc-50/70 hover:bg-zinc-100/70 py-9 px-4 cursor-pointer transition-colors">
                <UploadCloud className="w-8 h-8 text-zinc-400 mb-2" />
                <span className="text-sm font-medium text-zinc-800">
                  Click to upload menu card photos
                </span>
                <span className="text-xs text-zinc-500 mt-1">
                  Supports JPG, PNG, and WebP (up to 6 pages)
                </span>
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleAiFiles}
                  className="hidden"
                />
              </label>

              {photos.length > 0 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                    {photos.map((photo) => (
                      <div
                        key={photo.id}
                        className="relative rounded-xl border border-zinc-200 overflow-hidden bg-white"
                      >
                        <img
                          src={photo.dataUrl}
                          alt={photo.name}
                          className="w-full h-32 object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setPhotos((prev) => prev.filter((p) => p.id !== photo.id))
                          }
                          className="absolute top-2 right-2 p-1.5 rounded-lg bg-zinc-950/70 text-white hover:bg-red-600 cursor-pointer"
                          title="Remove photo"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                        <p className="px-2.5 py-1.5 text-[11px] text-zinc-600 truncate">
                          {photo.name}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                    <input
                      type="text"
                      value={styleNote}
                      onChange={(e) => setStyleNote(e.target.value)}
                      placeholder="Optional style note (e.g. 'Keep royal saffron feel' or 'Minimalist Bandra cafe')"
                      className="flex-1 h-10 rounded-lg border border-zinc-200 px-3 text-sm"
                    />
                    <Button onClick={runAnalyze} disabled={analyzing} size="lg">
                      <Wand2 className="w-4 h-4" />
                      {analyzing
                        ? "Analyzing Menu & Designing..."
                        : "Analyze Menu & Extract Items"}
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {design && (
            <div className="space-y-6">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between gap-3">
                  <div>
                    <CardTitle>Matched Website Theme &amp; Style</CardTitle>
                    <CardDescription>{design.rationale}</CardDescription>
                  </div>
                  <Badge variant={provider === "demo" ? "warning" : "success"}>
                    {provider === "demo"
                      ? "Demo Vision Mode"
                      : `Powered by ${provider.toUpperCase()} Vision`}
                  </Badge>
                </CardHeader>
                <CardContent className="grid gap-6 md:grid-cols-2">
                  <div className="space-y-3 text-sm">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-zinc-500 mb-1">
                          Matched Theme
                        </label>
                        <select
                          value={design.theme}
                          onChange={(e) =>
                            setDesign({
                              ...design,
                              theme: e.target.value as ThemeType,
                            })
                          }
                          className="w-full h-9 rounded-lg border border-zinc-200 px-2.5 text-sm bg-white"
                        >
                          <option value="cafe">Cafe Style</option>
                          <option value="indian">Traditional Indian Style</option>
                        </select>
                      </div>
                      <div className="flex gap-2">
                        <div className="flex-1">
                          <label className="block text-xs text-zinc-500 mb-1">
                            Primary
                          </label>
                          <input
                            type="color"
                            value={design.primary_color}
                            onChange={(e) =>
                              setDesign({ ...design, primary_color: e.target.value })
                            }
                            className="w-full h-9 rounded border border-zinc-200 cursor-pointer"
                          />
                        </div>
                        <div className="flex-1">
                          <label className="block text-xs text-zinc-500 mb-1">
                            Secondary
                          </label>
                          <input
                            type="color"
                            value={design.secondary_color}
                            onChange={(e) =>
                              setDesign({ ...design, secondary_color: e.target.value })
                            }
                            className="w-full h-9 rounded border border-zinc-200 cursor-pointer"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs text-zinc-500 mb-1">
                        Restaurant Tagline
                      </label>
                      <input
                        type="text"
                        value={design.description}
                        onChange={(e) =>
                          setDesign({ ...design, description: e.target.value })
                        }
                        className="w-full h-9 rounded-lg border border-zinc-200 px-3 text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-zinc-500 mb-1">
                        Hero Banner Headline
                      </label>
                      <input
                        type="text"
                        value={design.banner.title}
                        onChange={(e) =>
                          setDesign({
                            ...design,
                            banner: { ...design.banner, title: e.target.value },
                          })
                        }
                        className="w-full h-9 rounded-lg border border-zinc-200 px-3 text-xs"
                      />
                    </div>
                  </div>

                  <div
                    className="rounded-2xl border p-4 space-y-3"
                    style={{
                      backgroundColor:
                        design.theme === "indian" ? "#FFFBF2" : "#FAF6F0",
                      borderColor: `${design.secondary_color}66`,
                      color: design.theme === "indian" ? "#3B170E" : "#2C1E18",
                    }}
                  >
                    <div
                      className="rounded-xl p-4 text-white"
                      style={{ backgroundColor: design.primary_color }}
                    >
                      <span
                        className="inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider mb-1.5"
                        style={{ backgroundColor: design.secondary_color }}
                      >
                        {design.banner.promo_text}
                      </span>
                      <h3 className="font-serif text-lg font-bold">
                        {design.banner.title}
                      </h3>
                      <p className="text-xs opacity-90 mt-0.5">
                        {design.banner.subtitle}
                      </p>
                    </div>
                    <div className="rounded-xl bg-white p-3 border border-black/5 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Palette
                          className="w-4 h-4"
                          style={{ color: design.primary_color }}
                        />
                        <span className="text-xs font-medium">
                          {extractedItems[0]?.name || "Signature Dish"}
                        </span>
                      </div>
                      <span
                        className="text-xs font-semibold px-2.5 py-0.5 rounded-lg text-white"
                        style={{ backgroundColor: design.secondary_color }}
                      >
                        ₹{extractedItems[0]?.price_inr || 340}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <CardTitle>
                      Review Extracted Menu Items ({extractedItems.length})
                    </CardTitle>
                    <CardDescription>
                      Edit any dish name, category, description, or ₹ price before applying to your website.
                    </CardDescription>
                    <label className="mt-2 inline-flex items-center gap-2 text-xs text-zinc-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={replaceExisting}
                        onChange={(e) => setReplaceExisting(e.target.checked)}
                        className="rounded border-zinc-300"
                      />
                      Replace existing menu items &amp; banners with this extracted menu
                    </label>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Button
                      variant="outline"
                      onClick={() => applyAll(false)}
                      disabled={applying}
                    >
                      Save Draft Only
                    </Button>
                    <Button onClick={() => applyAll(true)} disabled={applying}>
                      <Sparkles className="w-4 h-4" />
                      {applying
                        ? "Publishing..."
                        : "Apply & Publish Live Website"}
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {extractedItems.map((item, idx) => (
                    <div
                      key={item.temp_id}
                      className="rounded-xl border border-zinc-200 p-3 grid gap-2.5 sm:grid-cols-12 items-center bg-zinc-50/40"
                    >
                      <div className="sm:col-span-1 flex justify-center">
                        {item.image_url ? (
                          <img
                            src={item.image_url}
                            alt={item.name}
                            referrerPolicy="no-referrer"
                            className="w-12 h-12 rounded-lg object-cover border border-zinc-200 bg-white shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-lg bg-zinc-100 border border-zinc-200 shrink-0" />
                        )}
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-[11px] text-zinc-500 mb-1">
                          Dish Name
                        </label>
                        <input
                          type="text"
                          value={item.name}
                          onChange={(e) =>
                            updateExtractedItem(idx, { name: e.target.value })
                          }
                          className="w-full h-8 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] text-zinc-500 mb-1">
                          Category
                        </label>
                        <input
                          type="text"
                          value={item.category_name}
                          onChange={(e) =>
                            updateExtractedItem(idx, {
                              category_name: e.target.value,
                            })
                          }
                          className="w-full h-8 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-[11px] text-zinc-500 mb-1">
                          Description
                        </label>
                        <input
                          type="text"
                          value={item.description}
                          onChange={(e) =>
                            updateExtractedItem(idx, {
                              description: e.target.value,
                            })
                          }
                          className="w-full h-8 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] text-zinc-500 mb-1">
                          Price (₹)
                        </label>
                        <input
                          type="number"
                          value={item.price_inr}
                          onChange={(e) =>
                            updateExtractedItem(idx, {
                              price_inr: Number(e.target.value),
                            })
                          }
                          className="w-full h-8 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs"
                        />
                      </div>
                      <div className="sm:col-span-1 flex items-center justify-end gap-1.5 pt-4">
                        <button
                          type="button"
                          onClick={() =>
                            updateExtractedItem(idx, { is_veg: !item.is_veg })
                          }
                          className={`h-8 px-2 rounded-lg border text-[11px] font-medium cursor-pointer ${
                            item.is_veg
                              ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                              : "border-red-300 bg-red-50 text-red-700"
                          }`}
                        >
                          {item.is_veg ? "Veg" : "Non"}
                        </button>
                        <button
                          type="button"
                          onClick={() => removeExtractedItem(idx)}
                          className="p-1.5 rounded-lg text-zinc-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      )}

      {/* Add/Edit Dish Modal */}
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
            <form
              onSubmit={handleSaveDish}
              className="p-5 space-y-4 max-h-[80vh] overflow-y-auto"
            >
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
                      onChange={handleDishImageFile}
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
