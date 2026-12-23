"use client";

import React from "react";
import { Search, MapPin, Clock, Phone, ExternalLink, Globe, X, Utensils } from "lucide-react";
import type { ThemeComponentProps } from "@/components/menu-themes/CafeTheme";
import { formatINR } from "@/lib/utils";

export function IndianTheme({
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
  const maroon = settings.primary_color || "#6B1D1D";
  const saffron = settings.secondary_color || "#D97706";
  const heroBanner = banners[0];

  return (
    <div className="min-h-screen bg-[#FFFBF2] text-[#3B170E]">
      {/* Top Ornamental Accent Strip */}
      <div
        className="h-1.5 w-full"
        style={{
          background: `linear-gradient(90deg, ${maroon} 0%, ${saffron} 50%, ${maroon} 100%)`,
        }}
      />

      {/* Header */}
      <header className="bg-white/90 backdrop-blur border-b border-[#EEDFC5]">
        <div className="mx-auto max-w-4xl px-4 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {restaurant.logo_url ? (
              <img
                src={restaurant.logo_url}
                alt={restaurant.name}
                className="w-11 h-11 rounded-xl object-cover border-2"
                style={{ borderColor: saffron }}
              />
            ) : (
              <div
                className="w-11 h-11 rounded-xl flex items-center justify-center text-white shrink-0 shadow-xs"
                style={{ backgroundColor: maroon }}
              >
                <Utensils className="w-5 h-5" />
              </div>
            )}
            <div className="min-w-0">
              <h1 className="font-serif text-xl sm:text-2xl font-bold tracking-tight truncate" style={{ color: maroon }}>
                {restaurant.name}
              </h1>
              {restaurant.city && (
                <p className="text-xs text-[#7C5A43] truncate">
                  {restaurant.address ? `${restaurant.address}, ` : ""}
                  {restaurant.city}
                </p>
              )}
            </div>
          </div>

          {restaurant.opening_hours && (
            <div className="hidden sm:flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border border-[#EEDFC5] bg-[#FFF8EA] text-[#5E3824]">
              <Clock className="w-3.5 h-3.5" style={{ color: saffron }} />
              {restaurant.opening_hours}
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 pb-16">
        {/* Hero Banner */}
        {heroBanner ? (
          <section
            className="mt-5 relative rounded-2xl overflow-hidden border-2 min-h-[210px] sm:min-h-[260px] flex items-end bg-[#3B170E] text-white"
            style={{ borderColor: `${saffron}66` }}
          >
            {heroBanner.image_url && (
              <img
                src={heroBanner.image_url}
                alt={heroBanner.title}
                className="absolute inset-0 w-full h-full object-cover opacity-55"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#2B0E08]/95 via-[#2B0E08]/40 to-transparent" />
            <div className="relative z-10 p-6 sm:p-8 max-w-xl">
              {heroBanner.promo_text && (
                <span
                  className="inline-block rounded-md px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-white mb-2.5"
                  style={{ backgroundColor: saffron }}
                >
                  {heroBanner.promo_text}
                </span>
              )}
              <h2 className="font-serif text-2xl sm:text-3xl font-bold leading-tight">
                {heroBanner.title}
              </h2>
              {heroBanner.subtitle && (
                <p className="mt-1.5 text-xs sm:text-sm text-[#FDEFD9] leading-relaxed">
                  {heroBanner.subtitle}
                </p>
              )}
            </div>
          </section>
        ) : (
          restaurant.description && (
            <section
              className="mt-5 rounded-2xl p-6 text-white"
              style={{ backgroundColor: maroon }}
            >
              <h2 className="font-serif text-2xl font-bold">{restaurant.name}</h2>
              <p className="mt-1.5 text-sm text-white/90">{restaurant.description}</p>
            </section>
          )
        )}

        {/* Search & Veg Filter */}
        <div className="mt-5 flex items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#9C7A5B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tandoori, biryani, naan, lassi..."
              className="w-full h-11 pl-10 pr-4 rounded-xl border border-[#E6D3B3] bg-white text-sm placeholder:text-[#B09579] focus:outline-none focus:ring-2 focus:ring-amber-600"
            />
          </div>
          <button
            type="button"
            onClick={() => setVegOnly(!vegOnly)}
            className={`h-11 px-4 rounded-xl border text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
              vegOnly
                ? "bg-emerald-700 text-white border-emerald-700"
                : "bg-white text-[#5E3824] border-[#E6D3B3]"
            }`}
          >
            Pure Veg
          </button>
        </div>

        {/* Sticky Category Bar */}
        <div className="sticky top-0 z-20 -mx-4 px-4 py-3 mt-3 bg-[#FFFBF2]/95 backdrop-blur border-b border-[#EEDFC5]">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            {categories.map((cat) => {
              const active = activeCategoryId === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onSelectCategory(cat.id)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer shrink-0"
                  style={
                    active
                      ? { backgroundColor: maroon, color: "#ffffff" }
                      : {
                          backgroundColor: "#ffffff",
                          color: "#5E3824",
                          border: "1px solid #E6D3B3",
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
                <div className="mb-4 flex items-center gap-3">
                  <div>
                    <h3
                      className="font-serif text-xl sm:text-2xl font-bold"
                      style={{ color: maroon }}
                    >
                      {cat.name}
                    </h3>
                    {cat.description && (
                      <p className="text-xs text-[#7C5A43] mt-0.5">
                        {cat.description}
                      </p>
                    )}
                  </div>
                  <div className="flex-1 h-px bg-[#E8D5B7]" />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  {catItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onOpenItem(item)}
                      className={`text-left rounded-2xl bg-white border border-[#EAD8BA] p-3.5 flex gap-3.5 items-center hover:shadow-md transition-shadow cursor-pointer ${
                        !item.is_available ? "opacity-60" : ""
                      }`}
                    >
                      {item.image_url && (
                        <img
                          src={item.image_url}
                          alt={item.name}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="w-24 h-24 rounded-xl object-cover shrink-0 bg-[#FFF4DE]"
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
                          <h4 className="font-semibold text-sm sm:text-base text-[#3B170E] truncate">
                            {item.name}
                          </h4>
                        </div>
                        {item.description && (
                          <p className="mt-1 text-xs text-[#7C5A43] line-clamp-2">
                            {item.description}
                          </p>
                        )}
                        <div className="mt-2.5 flex items-center justify-between">
                          <span
                            className="text-sm font-bold"
                            style={{ color: maroon }}
                          >
                            {formatINR(item.price_inr)}
                          </span>
                          {!item.is_available && (
                            <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200">
                              Unavailable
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

        {/* Footer */}
        <footer className="mt-14 rounded-2xl bg-white border border-[#EAD8BA] p-6">
          <h4 className="font-serif text-lg font-bold" style={{ color: maroon }}>
            {restaurant.name}
          </h4>
          {restaurant.description && (
            <p className="text-xs text-[#7C5A43] mt-1 max-w-xl">
              {restaurant.description}
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-4 text-xs text-[#5E3824]">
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
                className="inline-flex items-center gap-1.5 font-semibold underline"
                style={{ color: maroon }}
              >
                <MapPin className="w-3.5 h-3.5" />
                Directions on Google Maps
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
          className="fixed inset-0 z-50 bg-black/55 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={onCloseItem}
        >
          <div
            className="w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl bg-[#FFFBF2] border border-[#EAD8BA] overflow-hidden shadow-xl"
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
                  <h3 className="font-serif text-xl font-bold" style={{ color: maroon }}>
                    {selectedItem.name}
                  </h3>
                  <p className="text-base font-bold mt-1" style={{ color: saffron }}>
                    {formatINR(selectedItem.price_inr)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onCloseItem}
                  className="p-1.5 rounded-lg bg-[#F5E8CE] text-[#3B170E] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {selectedItem.description && (
                <p className="mt-3 text-sm text-[#5E3824] leading-relaxed">
                  {selectedItem.description}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
