"use client";

import React, { useEffect, useState } from "react";
import { KeyRound, CheckCircle2, Trash2, Sparkles, Database } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface SettingsData {
  supabaseConfigured: boolean;
  isVercel?: boolean;
  ai: {
    effectiveProvider: "openrouter" | "demo";
    model: string;
    hasKey: boolean;
    source: string;
    maskedKey: string;
    updatedAt: string | null;
    updatedBy: string | null;
  };
}

const VISION_MODELS = [
  { id: "google/gemini-2.5-flash", label: "Google Gemini 2.5 Flash (Fast Vision + OCR)" },
  { id: "openai/gpt-4o-mini", label: "OpenAI GPT-4o Mini (Vision + JSON)" },
  { id: "anthropic/claude-3.5-sonnet", label: "Anthropic Claude 3.5 Sonnet" },
];

export default function AdminSettingsPage() {
  const [data, setData] = useState<SettingsData | null>(null);
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState("google/gemini-2.5-flash");
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");

  async function load() {
    const res = await fetch("/api/admin/settings");
    if (res.ok) {
      const d = (await res.json()) as SettingsData;
      setData(d);
      setModel(d.ai.model || "google/gemini-2.5-flash");
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedMsg("");
    try {
      const payload: Record<string, unknown> = { model };
      if (apiKey.trim()) payload.openrouter_api_key = apiKey.trim();

      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        setApiKey("");
        setSavedMsg("OpenRouter API key & model saved securely.");
        await load();
      }
    } finally {
      setSaving(false);
    }
  }

  async function clearKey() {
    setSaving(true);
    await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clear_key: true }),
    });
    setSaving(false);
    await load();
  }

  if (!data) {
    return <div className="py-12 text-sm text-zinc-500">Loading platform settings...</div>;
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
          Platform Settings &amp; OpenRouter AI
        </h1>
        <p className="text-sm text-zinc-500 mt-0.5">
          Add your single OpenRouter API key here. It powers the unified AI Menu Extractor &amp; Website Theme Designer for all restaurants.
        </p>
      </div>

      {data.isVercel && !data.supabaseConfigured && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <strong>Vercel Serverless Notice:</strong> Without Supabase connected, keys saved in this form only persist in the current serverless instance. For permanent platform-wide AI across all routes on Vercel, also add <code className="font-mono bg-amber-100 px-1 rounded">OPENROUTER_API_KEY</code> in <strong>Vercel → Project Settings → Environment Variables</strong> and redeploy.
        </div>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-amber-600" />
              OpenRouter API Key
            </CardTitle>
            <CardDescription>
              One API key for Vision OCR, Menu Extraction &amp; Website Theme Design
            </CardDescription>
          </div>
          <Badge
            variant={data.ai.effectiveProvider === "openrouter" ? "success" : "warning"}
          >
            {data.ai.effectiveProvider === "openrouter"
              ? "OpenRouter Active"
              : "Demo Mode (No Key)"}
          </Badge>
        </CardHeader>
        <CardContent>
          {savedMsg && (
            <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {savedMsg}
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-4">
            <div className="rounded-xl border border-zinc-200 p-4 space-y-2.5 bg-zinc-50/50">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-zinc-800">
                  OpenRouter API Key
                </label>
                {data.ai.hasKey ? (
                  <div className="flex items-center gap-2">
                    <Badge variant="success">Saved: {data.ai.maskedKey}</Badge>
                    {data.ai.source === "admin_panel" && (
                      <button
                        type="button"
                        onClick={clearKey}
                        className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                        title="Remove saved key"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ) : (
                  <Badge variant="outline">Not set</Badge>
                )}
              </div>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="sk-or-v1-... (paste your OpenRouter API key)"
                className="w-full h-10 rounded-lg border border-zinc-200 bg-white px-3 text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-800 mb-1.5">
                Vision Model (via OpenRouter)
              </label>
              <select
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="w-full h-10 rounded-lg border border-zinc-200 bg-white px-3 text-sm"
              >
                {VISION_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-zinc-500">
                {data.ai.updatedAt
                  ? `Updated ${new Date(data.ai.updatedAt).toLocaleString("en-IN")} by ${data.ai.updatedBy}`
                  : "Stored securely on server (never exposed to clients)"}
              </span>
              <Button type="submit" disabled={saving}>
                <Sparkles className="w-4 h-4" />
                {saving ? "Saving..." : "Save OpenRouter Key"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {data.isVercel && !data.supabaseConfigured && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <strong>Vercel Serverless Notice:</strong> Without Supabase connected, keys saved in this form only persist in the current serverless instance. For permanent platform-wide AI across all routes on Vercel, also add <code className="font-mono bg-amber-100 px-1 rounded">OPENROUTER_API_KEY</code> in <strong>Vercel → Project Settings → Environment Variables</strong> and redeploy.
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="w-4 h-4 text-zinc-500" />
            Database &amp; Storage Mode
          </CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-between text-sm">
          <p className="text-xs text-zinc-500">
            Uses Supabase PostgreSQL + RLS when configured, or Local Demo Repository otherwise.
          </p>
          <Badge variant={data.supabaseConfigured ? "success" : "warning"}>
            {data.supabaseConfigured ? "Supabase Connected" : "Local Demo Mode"}
          </Badge>
        </CardContent>
      </Card>
    </div>
  );
}
