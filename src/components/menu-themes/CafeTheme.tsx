"use client";

import React from "react";
import { Search, MapPin, Clock, Phone, ExternalLink, Globe, X, Coffee } from "lucide-react";
import type { MenuItem, MenuSnapshot } from "@/lib/types";
import { formatINR } from "@/lib/utils";

export interface ThemeComponentProps {
  snapshot: MenuSnapshot;
  visibleItems: MenuItem[];
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  vegOnly: boolean;
  setVegOnly: (v: boolean) => void;
  activeCategoryId: string;
  onSelectCategory: (id: string) => void;
  selectedItem: MenuItem | null;
  onOpenItem: (item: MenuItem) => void;
  onCloseItem: () => void;
}

export function CafeTheme({
  snapshot,
  visibleItems,
  searchQuery,
  setSearchQuery,
  vegOnly,
  setVegOnly,
  activeCategoryId,
  onSelectCategory,
  selectedItem,
  onOpenItem,
  onCloseItem,
}: ThemeComponentProps) {
  const { restaurant, settings, categories, banners } = snapshot;
  const primary = settings.primary_color || "#3E2723";
  const secondary = settings.secondary_color || "#C8A27A";
  const heroBanner = banners[0];

  return (
    <div className="min-h-screen bg-[#FAF6F0] text-[#2C1E18]">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur border-b border-[#E8DFD3]">
        <div className="mx-auto max-w-4xl px-4 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {restaurant.logo_url ? (
              <img
                src={restaurant.logo_url}
                alt={restaurant.name}
                className="w-11 h-11 rounded-full object-cover border border-[#E8DFD3]"
              />
            ) : (
              <div
                className="w-11 h-11 rounded-full flex items-center justify-center text-white shrink-0"
                style={{ backgroundColor: primary }}
              >
                <Coffee className="w-5 h-5" />
              </div>
            )}
            <div className="min-w-0">
              <h1 className="font-serif text-xl sm:text-2xl font-semibold tracking-tight truncate">
                {restaurant.name}
              </h1>
              {restaurant.city && (
                <p className="text-xs text-[#7A6558] truncate">
                  {restaurant.address ? `${restaurant.address}, ` : ""}
                  {restaurant.city}
                </p>
              )}
            </div>
          </div>

          {restaurant.opening_hours && (
            <div className="hidden sm:flex items-center gap-1.5 text-xs text-[#6B5447] bg-[#F3ECE2] px-3 py-1.5 rounded-full">
              <Clock className="w-3.5 h-3.5" />
              {restaurant.opening_hours}
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 pb-16">
        {/* Hero Promotional Banner */}
        {heroBanner ? (
          <section className="mt-5 relative rounded-3xl overflow-hidden shadow-sm min-h-[210px] sm:min-h-[260px] flex items-end bg-[#2C1E18] text-white">
            {heroBanner.image_url && (
              <img
                src={heroBanner.image_url}
                alt={heroBanner.title}
                className="absolute inset-0 w-full h-full object-cover opacity-55"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#1F140F]/90 via-[#1F140F]/30 to-transparent" />
            <div className="relative z-10 p-6 sm:p-8 max-w-xl">
              {heroBanner.promo_text && (
                <span
                  className="inline-block rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white mb-2.5"
                  style={{ backgroundColor: secondary }}
                >
                  {heroBanner.promo_text}
                </span>
              )}
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold leading-tight">
                {heroBanner.title}
              </h2>
              {heroBanner.subtitle && (
                <p className="mt-1.5 text-xs sm:text-sm text-[#EFE6DA] leading-relaxed">
                  {heroBanner.subtitle}
                </p>
              )}
            </div>
          </section>
        ) : (
          restaurant.description && (
            <section
              className="mt-5 rounded-3xl p-6 text-white"
              style={{ backgroundColor: primary }}
            >
              <h2 className="font-serif text-2xl font-semibold">
                Welcome to {restaurant.name}
              </h2>
              <p className="mt-1.5 text-sm text-white/85">{restaurant.description}</p>
            </section>
          )
        )}

        {/* Search & Veg Filter */}
        <div className="mt-5 flex items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#8D7768] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search espresso, sourdough, pastries..."
              className="w-full h-11 pl-10 pr-4 rounded-2xl border border-[#E6DDD0] bg-white text-sm placeholder:text-[#A39285] focus:outline-none focus:ring-2 focus:ring-[#8D6E63]"
            />
          </div>
          <button
            type="button"
            onClick={() => setVegOnly(!vegOnly)}
            className={`h-11 px-4 rounded-2xl border text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
              vegOnly
                ? "bg-emerald-700 text-white border-emerald-700"
                : "bg-white text-[#4E3B31] border-[#E6DDD0]"
            }`}
          >
            Veg Only
          </button>
        </div>

        {/* Sticky Category Pills */}
        <div className="sticky top-0 z-20 -mx-4 px-4 py-3 mt-3 bg-[#FAF6F0]/95 backdrop-blur border-b border-[#EDE4D8]">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            {categories.map((cat) => {
              const active = activeCategoryId === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onSelectCategory(cat.id)}
                  className="px-4 py-2 rounded-full text-xs font-medium whitespace-nowrap transition-colors cursor-pointer shrink-0"
                  style={
                    active
                      ? { backgroundColor: primary, color: "#ffffff" }
                      : {
                          backgroundColor: "#ffffff",
                          color: "#5C473C",
                          border: "1px solid #E6DDD0",
                        }
                  }
                >
                  {cat.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Menu Sections */}
        <div className="mt-6 space-y-10">
          {categories.map((cat) => {
            const catItems = visibleItems.filter((i) => i.category_id === cat.id);
            if (catItems.length === 0) return null;
            return (
              <section key={cat.id} id={`cat-${cat.id}`} className="scroll-mt-20">
                <div className="mb-4 pb-2 border-b border-[#E8DFD3]">
                  <h3 className="font-serif text-xl sm:text-2xl font-semibold text-[#2C1E18]">
                    {cat.name}
                  </h3>
                  {cat.description && (
                    <p className="text-xs text-[#7A6558] mt-0.5">
                      {cat.description}
                    </p>
                  )}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  {catItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onOpenItem(item)}
                      className={`text-left rounded-2xl bg-white border border-[#EAE1D5] p-3.5 flex gap-3.5 items-center hover:shadow-md transition-shadow cursor-pointer ${
                        !item.is_available ? "opacity-60" : ""
                      }`}
                    >
                      {item.image_url && (
                        <img
                          src={item.image_url}
                          alt={item.name}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="w-24 h-24 rounded-xl object-cover shrink-0 bg-[#F3ECE2]"
                        />
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`w-3.5 h-3.5 rounded-xs border flex items-center justify-center shrink-0 ${
                              item.is_veg
                                ? "border-emerald-600"
                                : "border-red-600"
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                item.is_veg ? "bg-emerald-600" : "bg-red-600"
                              }`}
                            />
                          </span>
                          <h4 className="font-medium text-sm sm:text-base text-[#2C1E18] truncate">
                            {item.name}
                          </h4>
                        </div>
                        {item.description && (
                          <p className="mt-1 text-xs text-[#7A6558] line-clamp-2">
                            {item.description}
                          </p>
                        )}
                        <div className="mt-2.5 flex items-center justify-between">
                          <span
                            className="text-sm font-semibold"
                            style={{ color: primary }}
                          >
                            {formatINR(item.price_inr)}
                          </span>
                          {!item.is_available && (
                            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-600">
                              Sold Out
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            );
          })}
        </div>

        {/* Footer Contact & Location */}
        <footer className="mt-14 rounded-3xl bg-white border border-[#E8DFD3] p-6">
          <h4 className="font-serif text-lg font-semibold">{restaurant.name}</h4>
          {restaurant.description && (
            <p className="text-xs text-[#7A6558] mt-1 max-w-xl">
              {restaurant.description}
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-4 text-xs text-[#5C473C]">
            {restaurant.phone && (
              <a href={`tel:${restaurant.phone}`} className="inline-flex items-center gap-1.5 hover:underline">
                <Phone className="w-3.5 h-3.5" />
                {restaurant.phone}
              </a>
            )}
            {restaurant.opening_hours && (
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                {restaurant.opening_hours}
              </span>
            )}
            {restaurant.google_maps_url && (
              <a
                href={restaurant.google_maps_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 font-medium underline"
                style={{ color: primary }}
              >
                <MapPin className="w-3.5 h-3.5" />
                Open in Google Maps
              </a>
            )}
            {restaurant.instagram_url && (
              <a
                href={restaurant.instagram_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 hover:underline"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Instagram
              </a>
            )}
            {restaurant.website_url && (
              <a
                href={restaurant.website_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 hover:underline"
              >
                <Globe className="w-3.5 h-3.5" />
                Website
              </a>
            )}
          </div>
        </footer>
      </main>

      {/* Item Detail Modal */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={onCloseItem}
        >
          <div
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white overflow-hidden shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            {selectedItem.image_url && (
              <img
                src={selectedItem.image_url}
                alt={selectedItem.name}
                className="w-full h-56 object-cover"
              />
            )}
            <div className="p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-serif text-xl font-semibold text-[#2C1E18]">
                    {selectedItem.name}
                  </h3>
                  <p className="text-base font-semibold mt-1" style={{ color: primary }}>
                    {formatINR(selectedItem.price_inr)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onCloseItem}
                  className="p-1.5 rounded-full bg-[#F3ECE2] text-[#2C1E18] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {selectedItem.description && (
                <p className="mt-3 text-sm text-[#6B5447] leading-relaxed">
                  {selectedItem.description}
                </p>
              )}
              {!selectedItem.is_available && (
                <p className="mt-3 text-xs font-medium text-red-700">
                  Currently unavailable today
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
