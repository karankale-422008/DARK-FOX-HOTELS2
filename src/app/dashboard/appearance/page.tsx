"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, CheckCircle2, Sparkles } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { ThemeType } from "@/lib/types";

const THEME_PRESETS: Record<
  ThemeType,
  {
    name: string;
    subtitle: string;
    defaultPrimary: string;
    defaultSecondary: string;
    previewBg: string;
    previewText: string;
    previewAccent: string;
  }
> = {
  cafe: {
    name: "Cafe Style",
    subtitle: "Warm cream, coffee brown, beige & dark espresso editorial aesthetic.",
    defaultPrimary: "#3E2723",
    defaultSecondary: "#C8A27A",
    previewBg: "#FAF6F0",
    previewText: "#2C1E18",
    previewAccent: "#8D6E63",
  },
  indian: {
    name: "Traditional Indian Style",
    subtitle: "Warm ivory, saffron, deep maroon & muted gold hospitality aesthetic.",
    defaultPrimary: "#6B1D1D",
    defaultSecondary: "#D97706",
    previewBg: "#FFFBF2",
    previewText: "#3B170E",
    previewAccent: "#D97706",
  },
};

export default function AppearancePage() {
  const router = useRouter();
  const [theme, setTheme] = useState<ThemeType>("cafe");
  const [primaryColor, setPrimaryColor] = useState("#3E2723");
  const [secondaryColor, setSecondaryColor] = useState("#C8A27A");
  const [restaurantName, setRestaurantName] = useState("Your Restaurant");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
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
  }, []);

  function selectTheme(nextTheme: ThemeType) {
    setTheme(nextTheme);
    setPrimaryColor(THEME_PRESETS[nextTheme].defaultPrimary);
    setSecondaryColor(THEME_PRESETS[nextTheme].defaultSecondary);
  }

  async function saveAppearance() {
    setSaving(true);
    setSaved(false);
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
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  const preset = THEME_PRESETS[theme];

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
          Appearance &amp; Themes
        </h1>
        <p className="text-sm text-zinc-500 mt-0.5">
          Switch visual themes anytime without losing your menu items, categories, or prices.
        </p>
      </div>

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
              <Button onClick={saveAppearance} disabled={saving}>
                <Sparkles className="w-4 h-4" />
                {saving ? "Saving..." : "Save Theme to Draft"}
              </Button>
              {saved && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                  <CheckCircle2 className="w-4 h-4" />
                  Saved! Click Publish Changes to update live menu.
                </span>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Live Mobile Card Preview */}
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
  );
}
