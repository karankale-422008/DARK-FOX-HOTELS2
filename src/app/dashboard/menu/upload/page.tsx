"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { UploadCloud, Sparkles, Trash2, CheckCircle2, AlertCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { ExtractedMenuItemDraft } from "@/lib/types";

interface UploadedPhoto {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  dataUrl: string;
}

export default function MenuUploadPage() {
  const router = useRouter();
  const [photos, setPhotos] = useState<UploadedPhoto[]>([]);
  const [processing, setProcessing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState("");
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [extracted, setExtracted] = useState<ExtractedMenuItemDraft[]>([]);
  const [importedMsg, setImportedMsg] = useState("");

  function handleFiles(e: React.ChangeEvent<HTMLInputElement>) {
    setError("");
    const files = Array.from(e.target.files || []);
    for (const file of files) {
      if (file.size > 5 * 1024 * 1024) {
        setError(`"${file.name}" exceeds 5 MB.`);
        continue;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setPhotos((prev) => [
            ...prev.slice(0, 5),
            {
              id: `${file.name}-${Date.now()}-${Math.random()}`,
              name: file.name,
              mimeType: file.type || "image/jpeg",
              size: file.size,
              dataUrl: reader.result as string,
            },
          ]);
        }
      };
      reader.readAsDataURL(file);
    }
  }

  async function runExtraction() {
    if (photos.length === 0) return;
    setProcessing(true);
    setError("");
    setImportedMsg("");
    try {
      const res = await fetch("/api/owner/ocr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          images: photos.map((p) => ({
            name: p.name,
            mimeType: p.mimeType,
            size: p.size,
            dataUrl: p.dataUrl,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Extraction failed");
        return;
      }
      setIsDemoMode(Boolean(data.isDemoMode));
      setExtracted(data.items || []);
    } catch {
      setError("Network error while processing menu photos.");
    } finally {
      setProcessing(false);
    }
  }

  function updateDraft(idx: number, patch: Partial<ExtractedMenuItemDraft>) {
    setExtracted((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, ...patch } : item))
    );
  }

  function removeDraft(idx: number) {
    setExtracted((prev) => prev.filter((_, i) => i !== idx));
  }

  async function importToDraft() {
    if (extracted.length === 0) return;
    setImporting(true);
    setError("");
    try {
      const res = await fetch("/api/owner/ocr/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: extracted }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Import failed");
        return;
      }
      setImportedMsg(
        `Imported ${data.importedCount} items into your draft menu. Review them in Menu Management before publishing.`
      );
      setExtracted([]);
      router.refresh();
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
          AI Menu Card Upload &amp; Extraction
        </h1>
        <p className="text-sm text-zinc-500 mt-0.5">
          Upload photographs of your physical menu card. Extracted dishes always open as an editable draft and are never auto-published.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      {importedMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800 flex items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {importedMsg}
          </span>
          <Button size="sm" onClick={() => router.push("/dashboard/menu")}>
            Open Menu Editor
          </Button>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>1. Upload Menu Card Photographs</CardTitle>
          <CardDescription>
            Supports JPG, PNG, and WebP up to 5 MB each (max 6 pages).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-zinc-200 bg-zinc-50/70 hover:bg-zinc-100/70 py-10 px-4 cursor-pointer transition-colors">
            <UploadCloud className="w-8 h-8 text-zinc-400 mb-2" />
            <span className="text-sm font-medium text-zinc-800">
              Click to select menu card photos
            </span>
            <span className="text-xs text-zinc-500 mt-1">
              Clear, well-lit photos give the highest accuracy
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
            <div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {photos.map((photo) => (
                  <div
                    key={photo.id}
                    className="relative group rounded-xl border border-zinc-200 overflow-hidden bg-white"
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
              <div className="mt-4 flex justify-end">
                <Button onClick={runExtraction} disabled={processing}>
                  <Sparkles className="w-4 h-4" />
                  {processing ? "Extracting Menu Items..." : "Extract Menu Items"}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {extracted.length > 0 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <div>
              <CardTitle>2. Review &amp; Edit Extracted Draft</CardTitle>
              <CardDescription>
                Edit names, categories, descriptions, or ₹ prices before importing to your draft menu.
              </CardDescription>
            </div>
            {isDemoMode && (
              <Badge variant="warning">Demo Extraction Mode (No Vision Key)</Badge>
            )}
          </CardHeader>
          <CardContent className="space-y-3">
            {extracted.map((item, idx) => (
              <div
                key={item.temp_id}
                className="rounded-xl border border-zinc-200 p-3.5 grid gap-3 sm:grid-cols-12 items-start bg-zinc-50/40"
              >
                <div className="sm:col-span-3">
                  <label className="block text-[11px] text-zinc-500 mb-1">
                    Dish Name
                  </label>
                  <input
                    type="text"
                    value={item.name}
                    onChange={(e) => updateDraft(idx, { name: e.target.value })}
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
                      updateDraft(idx, { category_name: e.target.value })
                    }
                    className="w-full h-8 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="block text-[11px] text-zinc-500 mb-1">
                    Description
                  </label>
                  <input
                    type="text"
                    value={item.description}
                    onChange={(e) =>
                      updateDraft(idx, { description: e.target.value })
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
                      updateDraft(idx, { price_inr: Number(e.target.value) })
                    }
                    className="w-full h-8 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs"
                  />
                </div>
                <div className="sm:col-span-1 flex items-center justify-end gap-1.5 pt-5">
                  <button
                    type="button"
                    onClick={() => updateDraft(idx, { is_veg: !item.is_veg })}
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
                    onClick={() => removeDraft(idx)}
                    className="p-1.5 rounded-lg text-zinc-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}

            <div className="pt-3 flex justify-end">
              <Button onClick={importToDraft} disabled={importing}>
                {importing
                  ? "Importing..."
                  : `Import ${extracted.length} Items to Draft Menu`}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
