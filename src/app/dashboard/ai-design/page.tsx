"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Wand2, Sparkles, CheckCircle2, Palette, AlertCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface AiDesignResult {
  theme: "cafe" | "indian";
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

const SAMPLE_PROMPTS = [
  "Cozy coastal cafe with botanical greens, specialty pour-overs & sourdough brunch",
  "Royal Rajasthani heritage dining with deep maroon, saffron & tandoori specialties",
  "Modern minimalist espresso bar & French pastry shop",
];

export default function AiMenuDesignPage() {
  const router = useRouter();
  const [prompt, setPrompt] = useState("");
  const [generating, setGenerating] = useState(false);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState("");
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [result, setResult] = useState<AiDesignResult | null>(null);
  const [applied, setApplied] = useState(false);

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    if (!prompt.trim()) return;
    setGenerating(true);
    setError("");
    setApplied(false);
    try {
      const res = await fetch("/api/owner/ai-design", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "generate", prompt }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to generate design");
        return;
      }
      setIsDemoMode(Boolean(data.isDemoMode));
      setResult(data.design);
    } catch {
      setError("Network error while generating design.");
    } finally {
      setGenerating(false);
    }
  }

  async function handleApply() {
    if (!result) return;
    setApplying(true);
    setError("");
    try {
      const res = await fetch("/api/owner/ai-design", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "apply",
          design: {
            theme: result.theme,
            primary_color: result.primary_color,
            secondary_color: result.secondary_color,
            description: result.description,
            banner: result.banner,
          },
        }),
      });
      if (!res.ok) {
        const d = await res.json();
        setError(d.error || "Failed to apply design");
        return;
      }
      setApplied(true);
      router.refresh();
    } finally {
      setApplying(false);
    }
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
          AI Menu Design Studio
        </h1>
        <p className="text-sm text-zinc-500 mt-0.5">
          Describe your restaurant&apos;s ambiance, cuisine, or brand vibe. AI will craft a matching theme, colour palette, tagline, and hero banner for your draft menu.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      {applied && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800 flex items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            AI design applied to your draft! Click &ldquo;Publish Changes&rdquo; in the top bar to push it live.
          </span>
          <Button size="sm" variant="outline" onClick={() => router.push("/dashboard/appearance")}>
            View Appearance
          </Button>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Describe Your Restaurant Vibe</CardTitle>
          <CardDescription>
            Every generation is saved as a preview first—nothing goes live until you apply and publish.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleGenerate} className="space-y-4">
            <textarea
              rows={3}
              required
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g. Warm coastal cafe in Bandra with specialty pour-overs, sourdough brunch, and earthy espresso tones..."
              className="w-full rounded-xl border border-zinc-200 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
            />
            <div className="flex flex-wrap gap-2">
              {SAMPLE_PROMPTS.map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => setPrompt(sp)}
                  className="text-xs rounded-full border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 px-3 py-1 text-zinc-600 cursor-pointer"
                >
                  {sp}
                </button>
              ))}
            </div>
            <div className="flex justify-end">
              <Button type="submit" disabled={generating}>
                <Wand2 className="w-4 h-4" />
                {generating ? "Designing Menu..." : "Generate AI Menu Design"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {result && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <div>
              <CardTitle>AI Design Recommendation</CardTitle>
              <CardDescription>{result.rationale}</CardDescription>
            </div>
            {isDemoMode && (
              <Badge variant="warning">Demo AI Engine (No OpenAI Key)</Badge>
            )}
          </CardHeader>
          <CardContent className="grid gap-6 md:grid-cols-2">
            <div className="space-y-4 text-sm">
              <div className="flex items-center justify-between border-b border-zinc-100 pb-2.5">
                <span className="text-zinc-500">Selected Theme</span>
                <Badge variant="pro">
                  {result.theme === "indian"
                    ? "Traditional Indian Style"
                    : "Cafe Style"}
                </Badge>
              </div>
              <div className="flex items-center justify-between border-b border-zinc-100 pb-2.5">
                <span className="text-zinc-500">Colour Palette</span>
                <div className="flex items-center gap-2">
                  <span
                    className="w-5 h-5 rounded-full border border-zinc-200"
                    style={{ backgroundColor: result.primary_color }}
                    title={result.primary_color}
                  />
                  <span className="text-xs font-mono">{result.primary_color}</span>
                  <span
                    className="w-5 h-5 rounded-full border border-zinc-200"
                    style={{ backgroundColor: result.secondary_color }}
                    title={result.secondary_color}
                  />
                  <span className="text-xs font-mono">{result.secondary_color}</span>
                </div>
              </div>
              <div>
                <p className="text-xs text-zinc-500 mb-1">AI Tagline / Description</p>
                <p className="text-xs text-zinc-800 bg-zinc-50 p-3 rounded-lg border border-zinc-200">
                  {result.description}
                </p>
              </div>
              <Button onClick={handleApply} disabled={applying} className="w-full">
                <Sparkles className="w-4 h-4" />
                {applying ? "Applying to Draft..." : "Apply AI Design to Draft"}
              </Button>
            </div>

            {/* Live Preview Card */}
            <div
              className="rounded-2xl border p-5 space-y-4"
              style={{
                backgroundColor: result.theme === "indian" ? "#FFFBF2" : "#FAF6F0",
                borderColor: `${result.secondary_color}66`,
                color: result.theme === "indian" ? "#3B170E" : "#2C1E18",
              }}
            >
              <div
                className="rounded-xl p-5 text-white"
                style={{ backgroundColor: result.primary_color }}
              >
                <span
                  className="inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider mb-2"
                  style={{ backgroundColor: result.secondary_color }}
                >
                  {result.banner.promo_text}
                </span>
                <h3 className="font-serif text-xl font-bold">
                  {result.banner.title}
                </h3>
                <p className="text-xs opacity-90 mt-1">{result.banner.subtitle}</p>
              </div>

              <div className="rounded-xl bg-white p-3.5 border border-black/5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Palette className="w-4 h-4" style={{ color: result.primary_color }} />
                  <span className="text-xs font-medium">Sample Menu Card</span>
                </div>
                <span
                  className="text-xs font-semibold px-2.5 py-1 rounded-lg text-white"
                  style={{ backgroundColor: result.secondary_color }}
                >
                  ₹340
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
