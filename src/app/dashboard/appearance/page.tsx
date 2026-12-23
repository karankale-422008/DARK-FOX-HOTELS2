"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  CheckCircle2,
  Sparkles,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  ImagePlus,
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
import type { Banner, ThemeType } from "@/lib/types";

type AppearanceTab = "themes" | "banners";

const THEME_PRESETS: Record<
  ThemeType,
  {
    name: string;
    subtitle: string;
    defaultPrimary: string;
    defaultSecondary: string;
    previewBg: string;
    previewText: string;
  }
> = {
  cafe: {
    name: "Cafe Style",
    subtitle: "Warm cream, coffee brown, beige & dark espresso editorial aesthetic.",
    defaultPrimary: "#3E2723",
    defaultSecondary: "#C8A27A",
    previewBg: "#FAF6F0",
    previewText: "#2C1E18",
  },
  indian: {
    name: "Traditional Indian Style",
    subtitle: "Warm ivory, saffron, deep maroon & muted gold hospitality aesthetic.",
    defaultPrimary: "#6B1D1D",
    defaultSecondary: "#D97706",
    previewBg: "#FFFBF2",
    previewText: "#3B170E",
  },
};

export default function AppearanceAndBannersPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AppearanceTab>("themes");

  // Theme state
  const [theme, setTheme] = useState<ThemeType>("cafe");
  const [primaryColor, setPrimaryColor] = useState("#3E2723");
  const [secondaryColor, setSecondaryColor] = useState("#C8A27A");
  const [restaurantName, setRestaurantName] = useState("Your Restaurant");
  const [savingTheme, setSavingTheme] = useState(false);
  const [savedTheme, setSavedTheme] = useState(false);

  // Banners state
  const [banners, setBanners] = useState<Banner[]>([]);
  const [bannerForm, setBannerForm] = useState({
    title: "",
    subtitle: "",
    promo_text: "",
    image_url: "",
    is_enabled: true,
  });
  const [savingBanner, setSavingBanner] = useState(false);

  async function loadBanners() {
    const res = await fetch("/api/owner/banners");
    const data = await res.json();
    setBanners(data.banners || []);
  }

  useEffect(() => {
    const tabParam = new URLSearchParams(window.location.search).get("tab");
    if (tabParam === "banners" || tabParam === "themes") {
      setActiveTab(tabParam);
    }

    fetch("/api/owner/profile")
      .then((r) => r.json())
      .then((d) => {
        if (d.settings) {
          setTheme(d.settings.theme);
          setPrimaryColor(d.settings.primary_color);
          setSecondaryColor(d.settings.secondary_color);
        }
        if (d.restaurant) {
          setRestaurantName(d.restaurant.name);
        }
      });

    loadBanners();
  }, []);

  function selectTheme(nextTheme: ThemeType) {
    setTheme(nextTheme);
    setPrimaryColor(THEME_PRESETS[nextTheme].defaultPrimary);
    setSecondaryColor(THEME_PRESETS[nextTheme].defaultSecondary);
  }

  async function saveAppearance() {
    setSavingTheme(true);
    setSavedTheme(false);
    try {
      const res = await fetch("/api/owner/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          settings: {
            theme,
            primary_color: primaryColor,
            secondary_color: secondaryColor,
          },
        }),
      });
      if (res.ok) {
        setSavedTheme(true);
        setTimeout(() => setSavedTheme(false), 3000);
        router.refresh();
      }
    } finally {
      setSavingTheme(false);
    }
  }

  function handleBannerFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      alert("Please choose an image under 2 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setBannerForm((p) => ({ ...p, image_url: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleCreateBanner(e: React.FormEvent) {
    e.preventDefault();
    setSavingBanner(true);
    try {
      await fetch("/api/owner/banners", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bannerForm),
      });
      setBannerForm({
        title: "",
        subtitle: "",
        promo_text: "",
        image_url: "",
        is_enabled: true,
      });
      await loadBanners();
      router.refresh();
    } finally {
      setSavingBanner(false);
    }
  }

  async function toggleBannerEnabled(b: Banner) {
    await fetch(`/api/owner/banners/${b.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_enabled: !b.is_enabled }),
    });
    await loadBanners();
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
    await loadBanners();
  }

  async function deleteBanner(b: Banner) {
    if (!confirm(`Delete banner "${b.title}"?`)) return;
    await fetch(`/api/owner/banners/${b.id}`, { method: "DELETE" });
    await loadBanners();
    router.refresh();
  }

  const preset = THEME_PRESETS[theme];

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
          Appearance &amp; Banners
        </h1>
        <p className="text-sm text-zinc-500 mt-0.5">
          Customize your menu theme, colour palette, and promotional hero banners in one place.
        </p>
      </div>

      {/* Tabs */}
      <div className="border-b border-zinc-200 flex gap-1">
        <button
          type="button"
          onClick={() => setActiveTab("themes")}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 cursor-pointer transition-colors ${
            activeTab === "themes"
              ? "border-zinc-900 text-zinc-900"
              : "border-transparent text-zinc-500 hover:text-zinc-900"
          }`}
        >
          Themes &amp; Colours
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("banners")}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 cursor-pointer transition-colors ${
            activeTab === "banners"
              ? "border-zinc-900 text-zinc-900"
              : "border-transparent text-zinc-500 hover:text-zinc-900"
          }`}
        >
          Promotional Banners ({banners.length})
        </button>
      </div>

      {/* TAB 1: THEMES & COLOURS */}
      {activeTab === "themes" && (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
            {(["cafe", "indian"] as ThemeType[]).map((key) => {
              const item = THEME_PRESETS[key];
              const selected = theme === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => selectTheme(key)}
                  className={`text-left rounded-2xl border-2 p-5 transition-all cursor-pointer ${
                    selected
                      ? "border-zinc-900 bg-white shadow-sm"
                      : "border-zinc-200 bg-white/70 hover:border-zinc-300"
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-base font-semibold text-zinc-900">
                      {item.name}
                    </span>
                    {selected ? (
                      <Badge variant="pro">
                        <Check className="w-3 h-3 mr-1" /> Selected
                      </Badge>
                    ) : (
                      <Badge variant="outline">Select</Badge>
                    )}
                  </div>
                  <p className="text-xs text-zinc-500 mb-4">{item.subtitle}</p>
                  <div
                    className="rounded-xl p-4 border"
                    style={{
                      backgroundColor: item.previewBg,
                      borderColor: `${item.defaultSecondary}55`,
                      color: item.previewText,
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-serif text-sm font-semibold">
                        {restaurantName}
                      </span>
                      <span
                        className="text-[10px] px-2 py-0.5 rounded-full text-white"
                        style={{ backgroundColor: item.defaultPrimary }}
                      >
                        {key === "cafe" ? "Espresso & Brunch" : "Tandoor & Curry"}
                      </span>
                    </div>
                    <div className="mt-3 flex gap-2">
                      <div
                        className="h-2.5 w-16 rounded-full"
                        style={{ backgroundColor: item.defaultPrimary }}
                      />
                      <div
                        className="h-2.5 w-10 rounded-full"
                        style={{ backgroundColor: item.defaultSecondary }}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Theme Colour Palette</CardTitle>
                <CardDescription>
                  Fine-tune primary and secondary accents within your selected theme.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-zinc-900">Primary Colour</p>
                    <p className="text-xs text-zinc-500">Headers, active pills &amp; accents</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={primaryColor}
                      onChange={(e) => setPrimaryColor(e.target.value)}
                      className="h-9 w-12 rounded border border-zinc-200 cursor-pointer"
                    />
                    <span className="text-xs font-mono text-zinc-600">{primaryColor}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-zinc-900">Secondary Colour</p>
                    <p className="text-xs text-zinc-500">Badges, borders &amp; highlights</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={secondaryColor}
                      onChange={(e) => setSecondaryColor(e.target.value)}
                      className="h-9 w-12 rounded border border-zinc-200 cursor-pointer"
                    />
                    <span className="text-xs font-mono text-zinc-600">{secondaryColor}</span>
                  </div>
                </div>

                <div className="pt-3 flex items-center gap-3">
                  <Button onClick={saveAppearance} disabled={savingTheme}>
                    <Sparkles className="w-4 h-4" />
                    {savingTheme ? "Saving..." : "Save Theme to Draft"}
                  </Button>
                  {savedTheme && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                      <CheckCircle2 className="w-4 h-4" />
                      Saved! Click Publish Changes to update live menu.
                    </span>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Live Theme Preview</CardTitle>
                <CardDescription>{preset.name}</CardDescription>
              </CardHeader>
              <CardContent>
                <div
                  className="rounded-2xl border p-4 space-y-3"
                  style={{
                    backgroundColor: preset.previewBg,
                    borderColor: `${secondaryColor}66`,
                    color: preset.previewText,
                  }}
                >
                  <div
                    className="rounded-xl p-4 text-white"
                    style={{ backgroundColor: primaryColor }}
                  >
                    <p className="text-[10px] uppercase tracking-widest opacity-80">
                      Chef&apos;s Special
                    </p>
                    <p className="font-serif text-lg font-semibold mt-0.5">
                      {restaurantName}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white p-3 border border-black/5 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold">Signature Dish</p>
                      <p className="text-xs opacity-70">Freshly prepared to order</p>
                    </div>
                    <span
                      className="text-sm font-semibold px-2.5 py-1 rounded-lg text-white"
                      style={{ backgroundColor: secondaryColor }}
                    >
                      ₹340
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* TAB 2: PROMOTIONAL BANNERS */}
      {activeTab === "banners" && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Create Promotional Banner</CardTitle>
              <CardDescription>
                Preview updates live below before saving to your draft menu.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateBanner} className="grid gap-4 md:grid-cols-2">
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1">
                      Banner Title *
                    </label>
                    <input
                      type="text"
                      required
                      value={bannerForm.title}
                      onChange={(e) =>
                        setBannerForm({ ...bannerForm, title: e.target.value })
                      }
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
                      value={bannerForm.subtitle}
                      onChange={(e) =>
                        setBannerForm({ ...bannerForm, subtitle: e.target.value })
                      }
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
                      value={bannerForm.promo_text}
                      onChange={(e) =>
                        setBannerForm({ ...bannerForm, promo_text: e.target.value })
                      }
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
                        value={bannerForm.image_url}
                        onChange={(e) =>
                          setBannerForm({ ...bannerForm, image_url: e.target.value })
                        }
                        placeholder="https://..."
                        className="flex-1 h-9 rounded-lg border border-zinc-200 px-3 text-sm"
                      />
                      <label className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 text-xs font-medium cursor-pointer">
                        <ImagePlus className="w-3.5 h-3.5" />
                        Upload
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handleBannerFile}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>
                  <Button type="submit" disabled={savingBanner}>
                    <Plus className="w-4 h-4" />
                    {savingBanner ? "Adding..." : "Add Banner to Draft"}
                  </Button>
                </div>

                <div className="rounded-xl overflow-hidden border border-zinc-200 bg-zinc-900 text-white relative min-h-[210px] flex flex-col justify-end p-5">
                  {bannerForm.image_url && (
                    <img
                      src={bannerForm.image_url}
                      alt="Banner preview"
                      className="absolute inset-0 w-full h-full object-cover opacity-50"
                    />
                  )}
                  <div className="relative z-10">
                    {bannerForm.promo_text && (
                      <span className="inline-block rounded-full bg-amber-500 text-zinc-950 text-[11px] font-semibold px-2.5 py-0.5 mb-2">
                        {bannerForm.promo_text}
                      </span>
                    )}
                    <h3 className="text-lg font-semibold">
                      {bannerForm.title || "Your Banner Title"}
                    </h3>
                    <p className="text-xs text-zinc-200 mt-1">
                      {bannerForm.subtitle || "Promotional subtitle appears here."}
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
                      onClick={() => toggleBannerEnabled(b)}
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
      )}
    </div>
  );
}
