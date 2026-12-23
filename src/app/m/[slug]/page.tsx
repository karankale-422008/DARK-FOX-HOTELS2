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
  const result = await getPublishedMenuBySlug(slug);
  if (result.status !== "ok" || !result.snapshot) {
    return { title: `${slug} — Digital Menu` };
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
  const result = await getPublishedMenuBySlug(slug);
  const source = sp.src === "qr" ? "qr" : "direct";

  return (
    <PublicMenuClient
      slug={slug}
      snapshot={result.status === "ok" ? result.snapshot || null : null}
      fallbackStatus={result.status === "ok" ? undefined : result.status}
      source={source}
    />
  );
}
