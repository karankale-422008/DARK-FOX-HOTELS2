"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  UploadCloud,
  Sparkles,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Wand2,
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
import type { ExtractedMenuItemDraft, ThemeType } from "@/lib/types";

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

export default function UnifiedAiMenuStudioPage() {
  const router = useRouter();
  const [photos, setPhotos] = useState<UploadedPhoto[]>([]);
  const [styleNote, setStyleNote] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState("");
  const [provider, setProvider] = useState<"openrouter" | "demo">("demo");
  const [providerWarning, setProviderWarning] = useState("");
  const [restaurantInfo, setRestaurantInfo] = useState<Record<string, string>>({});
  const [design, setDesign] = useState<StudioDesign | null>(null);
  const [items, setItems] = useState<ExtractedMenuItemDraft[]>([]);
  const [appliedMsg, setAppliedMsg] = useState("");
  const [publishedSlug, setPublishedSlug] = useState("");
  const [replaceExisting, setReplaceExisting] = useState(true);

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

  async function handleFiles(e: React.ChangeEvent<HTMLInputElement>) {
    setError("");
    const files = Array.from(e.target.files || []);
    for (const file of files) {
      if (file.size > 15 * 1024 * 1024) {
        setError(`"${file.name}" exceeds 15 MB.`);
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
    setError("");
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
        setError(data.error || "Analysis failed");
        return;
      }
      setProvider(data.provider || "demo");
      setProviderWarning(data.providerWarning || "");
      setRestaurantInfo(data.restaurant_info || {});
      setDesign(data.design || null);
      setItems(data.items || []);
    } catch {
      setError("Network error while analyzing menu card.");
    } finally {
      setAnalyzing(false);
    }
  }

  function updateItem(idx: number, patch: Partial<ExtractedMenuItemDraft>) {
    setItems((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, ...patch } : item))
    );
  }

  function removeItem(idx: number) {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  }

  const applyAll = useCallback(async (publishNow: boolean) => {
    if (!design || items.length === 0) return;
    setApplying(true);
    setError("");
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
          items,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to apply AI studio changes");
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
      setItems([]);
      router.refresh();
    } catch {
      setError("Network error while applying changes.");
    } finally {
      setApplying(false);
    }
  }, [design, items, replaceExisting, restaurantInfo, router]);

  useEffect(() => {
    function onBeforePublish(e: Event) {
      if (design && items.length > 0) {
        e.preventDefault();
        applyAll(true);
      }
    }
    window.addEventListener("darkfox:before-publish", onBeforePublish);
    return () => window.removeEventListener("darkfox:before-publish", onBeforePublish);
  }, [design, items.length, applyAll]);

  return (
    <div className="space-y-6 max-w-6xl">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
          AI Menu &amp; Website Studio
        </h1>
        <p className="text-sm text-zinc-500 mt-0.5">
          Upload your physical menu card photograph. AI will analyze its visual theme, design your matching Darkfox website, and extract all dishes into an editable draft.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      {providerWarning && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>
            <strong>OpenRouter Notice:</strong> {providerWarning} — showing Demo Mode preview instead.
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
            <Button size="sm" variant="outline" onClick={() => router.push("/dashboard/menu")}>
              Open Menu Editor
            </Button>
          </div>
        </div>
      )}

      {/* Step 1: Upload Menu Card */}
      <Card>
        <CardHeader>
          <CardTitle>1. Upload Menu Card Photograph(s)</CardTitle>
          <CardDescription>
            Supports JPG, PNG, and WebP up to 5 MB each. AI reads both the dishes and the card&apos;s visual aesthetic.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-zinc-200 bg-zinc-50/70 hover:bg-zinc-100/70 py-9 px-4 cursor-pointer transition-colors">
            <UploadCloud className="w-8 h-8 text-zinc-400 mb-2" />
            <span className="text-sm font-medium text-zinc-800">
              Click to upload menu card photos
            </span>
            <span className="text-xs text-zinc-500 mt-1">
              Up to 6 pages — clear lighting gives best OCR &amp; colour accuracy
            </span>
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFiles}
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
                    : "Analyze Menu & Design Website"}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Step 2: Unified AI Website Design + Extracted Dishes */}
      {design && (
        <div className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-3">
              <div>
                <CardTitle>2. AI-Matched Website Theme &amp; Style</CardTitle>
                <CardDescription>{design.rationale}</CardDescription>
              </div>
              <Badge variant={provider === "demo" ? "warning" : "success"}>
                {provider === "demo"
                  ? "Demo Vision Mode (Set API key in Super Admin)"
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

              {/* Live Theme Preview */}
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
                      {items[0]?.name || "Signature Dish"}
                    </span>
                  </div>
                  <span
                    className="text-xs font-semibold px-2.5 py-0.5 rounded-lg text-white"
                    style={{ backgroundColor: design.secondary_color }}
                  >
                    ₹{items[0]?.price_inr || 340}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Extracted Menu Items */}
          <Card>
            <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <CardTitle>
                  3. Review Extracted Menu Items ({items.length})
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
              {items.map((item, idx) => (
                <div
                  key={item.temp_id}
                  className="rounded-xl border border-zinc-200 p-3 grid gap-2.5 sm:grid-cols-12 items-center bg-zinc-50/40"
                >
                  <div className="sm:col-span-1 flex justify-center">
                    {item.image_url ? (
                      <img
                        src={item.image_url}
                        alt={item.name}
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
                      onChange={(e) => updateItem(idx, { name: e.target.value })}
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
                        updateItem(idx, { category_name: e.target.value })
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
                        updateItem(idx, { description: e.target.value })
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
                        updateItem(idx, { price_inr: Number(e.target.value) })
                      }
                      className="w-full h-8 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs"
                    />
                  </div>
                  <div className="sm:col-span-1 flex items-center justify-end gap-1.5 pt-4">
                    <button
                      type="button"
                      onClick={() => updateItem(idx, { is_veg: !item.is_veg })}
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
                      onClick={() => removeItem(idx)}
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
  );
}
