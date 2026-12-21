import React from "react";
import type { Metadata } from "next";
import { getPublishedMenuBySlug } from "@/lib/repository";
import { PublicMenuClient } from "@/components/menu-themes/PublicMenuClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const result = getPublishedMenuBySlug(slug);
  if (result.status !== "ok" || !result.snapshot) {
    return { title: "Menu Unavailable" };
  }
  return {
    title: `${result.snapshot.restaurant.name} — Digital Menu`,
    description: result.snapshot.restaurant.description,
  };
}

export default async function PublicMenuPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ src?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const result = getPublishedMenuBySlug(slug);

  if (result.status !== "ok" || !result.snapshot) {
    return (
      <div className="min-h-screen bg-zinc-50 flex items-center justify-center p-6 text-center">
        <div className="max-w-md rounded-2xl border border-zinc-200 bg-white p-8 shadow-xs">
          <h1 className="text-xl font-semibold text-zinc-900">
            {result.status === "suspended"
              ? "Menu Temporarily Unavailable"
              : result.status === "unpublished"
              ? "Menu Coming Soon"
              : "Restaurant Menu Not Found"}
          </h1>
          <p className="mt-2 text-sm text-zinc-500">
            {result.status === "suspended"
              ? "This restaurant menu is currently paused. Please ask your server for assistance."
              : result.status === "unpublished"
              ? "This restaurant is still preparing its digital menu. Please check back shortly."
              : "The menu link you scanned does not match an active restaurant."}
          </p>
        </div>
      </div>
    );
  }

  const source = sp.src === "qr" ? "qr" : "direct";
  return <PublicMenuClient snapshot={result.snapshot} source={source} />;
}
