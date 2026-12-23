"use client";

import React, { useEffect, useState } from "react";
import { Download, Printer, ExternalLink, QrCode } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface QrData {
  restaurantName: string;
  slug: string;
  isPublished: boolean;
  targetUrl: string;
  displayUrl: string;
  scanCount: number;
  pngDataUrl: string;
  svgString: string;
  needsDatabaseForMultiDevice?: boolean;
}

export default function QrCodePage() {
  const [qr, setQr] = useState<QrData | null>(null);

  useEffect(() => {
    fetch("/api/owner/qr")
      .then((r) => r.json())
      .then((d) => setQr(d));
  }, []);

  function downloadPng() {
    if (!qr) return;
    const a = document.createElement("a");
    a.href = qr.pngDataUrl;
    a.download = `${qr.slug}-darkfox-qr.png`;
    a.click();
  }

  function downloadSvg() {
    if (!qr) return;
    const blob = new Blob([qr.svgString], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${qr.slug}-darkfox-qr.svg`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (!qr) {
    return <div className="py-12 text-sm text-zinc-500">Generating QR code...</div>;
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="no-print">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
          QR Code &amp; Printable Poster
        </h1>
        <p className="text-sm text-zinc-500 mt-0.5">
          Your QR code points permanently to your menu URL. Updating prices, items, or themes never changes this QR code.
        </p>
      </div>

      {qr.needsDatabaseForMultiDevice && (
        <div className="no-print rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <strong>Multi-Device QR Notice:</strong> This Vercel deployment is currently running in Demo Mode without Supabase connected. Newly registered restaurants work on this browser, while scanning from a separate phone requires adding your Supabase credentials (<code className="font-mono bg-amber-100 px-1 rounded">NEXT_PUBLIC_SUPABASE_URL</code>, <code className="font-mono bg-amber-100 px-1 rounded">SUPABASE_SERVICE_ROLE_KEY</code>) in Vercel Environment Variables.
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2 items-start">
        <Card className="no-print">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Permanent Menu QR</CardTitle>
              <Badge variant={qr.isPublished ? "success" : "warning"}>
                {qr.isPublished ? "Live & Active" : "Publish Menu First"}
              </Badge>
            </div>
            <CardDescription>
              Total recorded QR scans: <strong>{qr.scanCount}</strong>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-6 flex flex-col items-center">
              <img
                src={qr.pngDataUrl}
                alt={`QR code for ${qr.restaurantName}`}
                className="w-52 h-52 rounded-lg bg-white p-2 border border-zinc-200"
              />
              <p className="mt-3 text-xs font-mono text-zinc-600 break-all text-center">
                {qr.displayUrl}
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <Button onClick={downloadPng}>
                <Download className="w-4 h-4" />
                Download PNG
              </Button>
              <Button variant="outline" onClick={downloadSvg}>
                <Download className="w-4 h-4" />
                Download SVG
              </Button>
              <Button variant="outline" onClick={() => window.print()}>
                <Printer className="w-4 h-4" />
                Print Table Poster
              </Button>
              <a
                href={`/m/${qr.slug}?src=qr`}
                target="_blank"
                rel="noreferrer"
                className="h-9 px-3.5 inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white text-sm font-medium text-zinc-700 hover:bg-zinc-50"
              >
                <ExternalLink className="w-4 h-4" />
                Test Scan URL
              </a>
            </div>
          </CardContent>
        </Card>

        {/* Printable Table Poster */}
        <div className="rounded-2xl border-2 border-zinc-900 bg-white p-8 text-center shadow-sm">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-700 mb-2">
            <QrCode className="w-3.5 h-3.5" />
            Digital Menu
          </div>
          <h2 className="font-serif text-3xl font-bold text-zinc-900">
            {qr.restaurantName}
          </h2>
          <p className="mt-2 text-sm font-medium text-zinc-600">
            Scan to View Menu
          </p>

          <div className="my-6 inline-block rounded-2xl border border-zinc-200 p-4 bg-white">
            <img
              src={qr.pngDataUrl}
              alt="Printable QR Poster"
              className="w-56 h-56 mx-auto"
            />
          </div>

          <p className="text-xs text-zinc-500">
            Point your phone camera at the QR code above — no app required.
          </p>
          <p className="mt-4 pt-4 border-t border-zinc-100 text-[11px] font-medium text-zinc-400">
            Powered by DARKFOX.IN
          </p>
        </div>
      </div>
    </div>
  );
}
