"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, ArrowUp, ArrowDown, ImagePlus } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { Banner } from "@/lib/types";

export default function BannersPage() {
  const router = useRouter();
  const [banners, setBanners] = useState<Banner[]>([]);
  const [form, setForm] = useState({
    title: "",
    subtitle: "",
    promo_text: "",
    image_url: "",
    is_enabled: true,
  });
  const [saving, setSaving] = useState(false);

  async function load() {
    const res = await fetch("/api/owner/banners");
    const data = await res.json();
    setBanners(data.banners || []);
  }

  useEffect(() => {
    load();
  }, []);

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      alert("Please choose an image under 2 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setForm((p) => ({ ...p, image_url: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await fetch("/api/owner/banners", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      setForm({ title: "", subtitle: "", promo_text: "", image_url: "", is_enabled: true });
      await load();
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function toggleEnabled(b: Banner) {
    await fetch(`/api/owner/banners/${b.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_enabled: !b.is_enabled }),
    });
    await load();
    router.refresh();
  }

  async function moveBanner(b: Banner, dir: -1 | 1) {
    const idx = banners.findIndex((x) => x.id === b.id);
    const swap = banners[idx + dir];
    if (!swap) return;
    await Promise.all([
      fetch(`/api/owner/banners/${b.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ display_order: swap.display_order }),
      }),
      fetch(`/api/owner/banners/${swap.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ display_order: b.display_order }),
      }),
    ]);
    await load();
  }

  async function deleteBanner(b: Banner) {
    if (!confirm(`Delete banner "${b.title}"?`)) return;
    await fetch(`/api/owner/banners/${b.id}`, { method: "DELETE" });
    await load();
    router.refresh();
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
          Banner Management
        </h1>
        <p className="text-sm text-zinc-500 mt-0.5">
          Create promotional hero banners for seasonal specials, combos, or chef highlights.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Create Promotional Banner</CardTitle>
          <CardDescription>
            Preview updates live below before saving to your draft menu.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="grid gap-4 md:grid-cols-2">
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Banner Title *
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. Weekend Brunch & Pour-Overs"
                  className="w-full h-9 rounded-lg border border-zinc-200 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Subtitle
                </label>
                <input
                  type="text"
                  value={form.subtitle}
                  onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                  placeholder="Served Saturdays & Sundays until 2 PM"
                  className="w-full h-9 rounded-lg border border-zinc-200 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Promotional Tag / Offer
                </label>
                <input
                  type="text"
                  value={form.promo_text}
                  onChange={(e) => setForm({ ...form, promo_text: e.target.value })}
                  placeholder="20% off signature cold brews"
                  className="w-full h-9 rounded-lg border border-zinc-200 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Banner Image (URL or Upload)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={form.image_url}
                    onChange={(e) => setForm({ ...form, image_url: e.target.value })}
                    placeholder="https://..."
                    className="flex-1 h-9 rounded-lg border border-zinc-200 px-3 text-sm"
                  />
                  <label className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 text-xs font-medium cursor-pointer">
                    <ImagePlus className="w-3.5 h-3.5" />
                    Upload
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleFile}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
              <Button type="submit" disabled={saving}>
                <Plus className="w-4 h-4" />
                {saving ? "Adding..." : "Add Banner to Draft"}
              </Button>
            </div>

            {/* Live Preview */}
            <div className="rounded-xl overflow-hidden border border-zinc-200 bg-zinc-900 text-white relative min-h-[210px] flex flex-col justify-end p-5">
              {form.image_url && (
                <img
                  src={form.image_url}
                  alt="Banner preview"
                  className="absolute inset-0 w-full h-full object-cover opacity-50"
                />
              )}
              <div className="relative z-10">
                {form.promo_text && (
                  <span className="inline-block rounded-full bg-amber-500 text-zinc-950 text-[11px] font-semibold px-2.5 py-0.5 mb-2">
                    {form.promo_text}
                  </span>
                )}
                <h3 className="text-lg font-semibold">
                  {form.title || "Your Banner Title"}
                </h3>
                <p className="text-xs text-zinc-200 mt-1">
                  {form.subtitle || "Promotional subtitle appears here."}
                </p>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Active &amp; Draft Banners ({banners.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {banners.map((b) => (
            <div
              key={b.id}
              className="rounded-xl border border-zinc-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                {b.image_url ? (
                  <img
                    src={b.image_url}
                    alt={b.title}
                    className="w-24 h-14 rounded-lg object-cover border border-zinc-200 shrink-0"
                  />
                ) : (
                  <div className="w-24 h-14 rounded-lg bg-zinc-100 border border-zinc-200 shrink-0" />
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-zinc-900 truncate">
                      {b.title}
                    </p>
                    <Badge variant={b.is_enabled ? "success" : "outline"}>
                      {b.is_enabled ? "Enabled" : "Disabled"}
                    </Badge>
                  </div>
                  <p className="text-xs text-zinc-500 truncate mt-0.5">
                    {b.subtitle}
                  </p>
                  {b.promo_text && (
                    <p className="text-[11px] font-medium text-amber-700 mt-0.5">
                      {b.promo_text}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => toggleEnabled(b)}
                  className="h-8 px-2.5 rounded-lg border border-zinc-200 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                >
                  {b.is_enabled ? "Disable" : "Enable"}
                </button>
                <button
                  type="button"
                  onClick={() => moveBanner(b, -1)}
                  className="p-1.5 rounded-lg border border-zinc-200 text-zinc-500 hover:bg-zinc-50 cursor-pointer"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveBanner(b, 1)}
                  className="p-1.5 rounded-lg border border-zinc-200 text-zinc-500 hover:bg-zinc-50 cursor-pointer"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => deleteBanner(b)}
                  className="p-1.5 rounded-lg border border-zinc-200 text-red-600 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
