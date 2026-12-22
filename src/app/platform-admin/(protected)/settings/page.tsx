"use client";

import React, { useEffect, useState } from "react";
import { KeyRound, CheckCircle2, Trash2, Sparkles, Database } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface SettingsData {
  supabaseConfigured: boolean;
  ai: {
    selectedProvider: "openai" | "gemini";
    effectiveProvider: "openai" | "gemini" | "demo";
    hasOpenAiKey: boolean;
    openAiSource: string;
    openAiMasked: string;
    hasGeminiKey: boolean;
    geminiSource: string;
    geminiMasked: string;
    updatedAt: string | null;
    updatedBy: string | null;
  };
}

export default function AdminSettingsPage() {
  const [data, setData] = useState<SettingsData | null>(null);
  const [provider, setProvider] = useState<"openai" | "gemini">("openai");
  const [openAiKey, setOpenAiKey] = useState("");
  const [geminiKey, setGeminiKey] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");

  async function load() {
    const res = await fetch("/api/admin/settings");
    if (res.ok) {
      const d = (await res.json()) as SettingsData;
      setData(d);
      setProvider(d.ai.selectedProvider);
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
      const payload: Record<string, unknown> = { provider };
      if (openAiKey.trim()) payload.openai_api_key = openAiKey.trim();
      if (geminiKey.trim()) payload.gemini_api_key = geminiKey.trim();

      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        setOpenAiKey("");
        setGeminiKey("");
        setSavedMsg("AI API configuration saved securely.");
        await load();
      }
    } finally {
      setSaving(false);
    }
  }

  async function clearKey(target: "openai" | "gemini") {
    setSaving(true);
    await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        target === "openai" ? { clear_openai: true } : { clear_gemini: true }
      ),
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
          Platform Settings &amp; AI API Keys
        </h1>
        <p className="text-sm text-zinc-500 mt-0.5">
          Configure the original Vision AI provider used by all restaurants for menu extraction and website theme design. Keys are stored server-side and never exposed to clients.
        </p>
      </div>

      {/* AI Provider & API Key Slot */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-amber-600" />
              Vision AI API Configuration
            </CardTitle>
            <CardDescription>
              Powers the unified AI Menu Extractor &amp; Website Theme Designer
            </CardDescription>
          </div>
          <Badge
            variant={
              data.ai.effectiveProvider === "demo" ? "warning" : "success"
            }
          >
            {data.ai.effectiveProvider === "demo"
              ? "Demo Mode (No Key)"
              : `Active: ${data.ai.effectiveProvider.toUpperCase()}`}
          </Badge>
        </CardHeader>
        <CardContent>
          {savedMsg && (
            <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {savedMsg}
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-5">
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-2">
                Active AI Provider
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setProvider("openai")}
                  className={`rounded-xl border p-3 text-left cursor-pointer transition-colors ${
                    provider === "openai"
                      ? "border-zinc-900 bg-zinc-900 text-white"
                      : "border-zinc-200 bg-white text-zinc-800 hover:bg-zinc-50"
                  }`}
                >
                  <p className="text-sm font-semibold">OpenAI Vision</p>
                  <p className={`text-xs mt-0.5 ${provider === "openai" ? "text-zinc-300" : "text-zinc-500"}`}>
                    gpt-4o-mini multimodal
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setProvider("gemini")}
                  className={`rounded-xl border p-3 text-left cursor-pointer transition-colors ${
                    provider === "gemini"
                      ? "border-zinc-900 bg-zinc-900 text-white"
                      : "border-zinc-200 bg-white text-zinc-800 hover:bg-zinc-50"
                  }`}
                >
                  <p className="text-sm font-semibold">Google Gemini Vision</p>
                  <p className={`text-xs mt-0.5 ${provider === "gemini" ? "text-zinc-300" : "text-zinc-500"}`}>
                    gemini-2.5-flash multimodal
                  </p>
                </button>
              </div>
            </div>

            {/* OpenAI API Key Slot */}
            <div className="rounded-xl border border-zinc-200 p-4 space-y-2.5 bg-zinc-50/50">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-zinc-800">
                  OpenAI API Key
                </label>
                {data.ai.hasOpenAiKey ? (
                  <div className="flex items-center gap-2">
                    <Badge variant="success">Saved: {data.ai.openAiMasked}</Badge>
                    {data.ai.openAiSource === "admin_panel" && (
                      <button
                        type="button"
                        onClick={() => clearKey("openai")}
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
                value={openAiKey}
                onChange={(e) => setOpenAiKey(e.target.value)}
                placeholder="sk-proj-... (paste new OpenAI API key to set or replace)"
                className="w-full h-9 rounded-lg border border-zinc-200 bg-white px-3 text-sm font-mono"
              />
            </div>

            {/* Gemini API Key Slot */}
            <div className="rounded-xl border border-zinc-200 p-4 space-y-2.5 bg-zinc-50/50">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-zinc-800">
                  Google Gemini API Key
                </label>
                {data.ai.hasGeminiKey ? (
                  <div className="flex items-center gap-2">
                    <Badge variant="success">Saved: {data.ai.geminiMasked}</Badge>
                    {data.ai.geminiSource === "admin_panel" && (
                      <button
                        type="button"
                        onClick={() => clearKey("gemini")}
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
                value={geminiKey}
                onChange={(e) => setGeminiKey(e.target.value)}
                placeholder="AIza... (paste new Gemini API key to set or replace)"
                className="w-full h-9 rounded-lg border border-zinc-200 bg-white px-3 text-sm font-mono"
              />
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-xs text-zinc-500">
                {data.ai.updatedAt
                  ? `Last updated ${new Date(data.ai.updatedAt).toLocaleString("en-IN")} by ${data.ai.updatedBy}`
                  : "Using environment / demo fallback"}
              </span>
              <Button type="submit" disabled={saving}>
                <Sparkles className="w-4 h-4" />
                {saving ? "Saving..." : "Save AI API Settings"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Database Status */}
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
