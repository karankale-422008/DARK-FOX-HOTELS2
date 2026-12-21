import Link from "next/link";
import {
  QrCode,
  Sparkles,
  Palette,
  BarChart3,
  ArrowRight,
  ExternalLink,
  ShieldCheck,
  Store,
} from "lucide-react";
import { DarkfoxLogo } from "@/components/brand/DarkfoxLogo";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/">
            <DarkfoxLogo />
          </Link>
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-600">
            <a href="#features" className="hover:text-zinc-900 transition-colors">
              Features
            </a>
            <a href="#demos" className="hover:text-zinc-900 transition-colors">
              Live Menus
            </a>
            <Link
              href="/platform-admin/login"
              className="hover:text-zinc-900 transition-colors"
            >
              Platform Admin
            </Link>
          </nav>
          <div className="flex items-center gap-2.5">
            <Link
              href="/login"
              className="h-9 px-3.5 inline-flex items-center text-sm font-medium text-zinc-700 hover:text-zinc-900 rounded-lg hover:bg-zinc-100 transition-colors"
            >
              Owner Login
            </Link>
            <Link
              href="/signup"
              className="h-9 px-4 inline-flex items-center gap-1.5 text-sm font-medium bg-zinc-900 text-white rounded-lg hover:bg-zinc-800 transition-colors"
            >
              Create Menu
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-16 pb-14 sm:pt-24 sm:pb-20">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs font-medium text-zinc-700 mb-6">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              Multi-Tenant Restaurant QR Menu Platform
            </div>
            <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight text-zinc-950 leading-[1.1]">
              Turn your physical menu card into a{" "}
              <span className="text-amber-700">fast, mobile-first QR menu</span>{" "}
              in minutes.
            </h1>
            <p className="mt-5 text-lg text-zinc-600 leading-relaxed max-w-2xl">
              DARKFOX.IN gives restaurants an instant digital menu, AI menu-card
              photo extraction, curated Cafe &amp; Traditional Indian themes,
              permanent printable QR posters, and real-time guest analytics.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/signup"
                className="h-11 px-6 inline-flex items-center gap-2 rounded-xl bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 transition-colors"
              >
                <Store className="w-4 h-4" />
                Register Your Restaurant
              </Link>
              <Link
                href="/login"
                className="h-11 px-5 inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white text-zinc-800 text-sm font-medium hover:bg-zinc-100 transition-colors"
              >
                Restaurant Owner Demo
              </Link>
              <Link
                href="/platform-admin/login"
                className="h-11 px-5 inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white text-zinc-600 text-sm font-medium hover:bg-zinc-100 transition-colors"
              >
                <ShieldCheck className="w-4 h-4" />
                Company Super Admin
              </Link>
            </div>
          </div>

          {/* 3 Experience Cards */}
          <div id="demos" className="mt-16 grid gap-5 md:grid-cols-3">
            <div className="rounded-2xl border border-zinc-200 bg-white p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-amber-700">
                    Customer Experience
                  </span>
                  <span className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-medium text-amber-800">
                    Cafe Style
                  </span>
                </div>
                <h2 className="mt-3 text-lg font-semibold text-zinc-900">
                  Cafe Blue — Bandra
                </h2>
                <p className="mt-1.5 text-sm text-zinc-600">
                  Warm cream &amp; espresso editorial menu with sourdough brunch,
                  single-origin pour-overs, and instant mobile search.
                </p>
              </div>
              <Link
                href="/m/cafe-blue?src=qr"
                target="_blank"
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-zinc-900 hover:text-amber-700"
              >
                Open Public Menu
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-white p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-red-800">
                    Customer Experience
                  </span>
                  <span className="rounded-full bg-red-50 border border-red-200 px-2.5 py-0.5 text-[11px] font-medium text-red-900">
                    Traditional Indian
                  </span>
                </div>
                <h2 className="mt-3 text-lg font-semibold text-zinc-900">
                  Royal Dhaba — Gurugram
                </h2>
                <p className="mt-1.5 text-sm text-zinc-600">
                  Warm ivory, saffron &amp; deep maroon Indian dining menu with
                  tandoori starters, dal makhani, breads &amp; dum biryani.
                </p>
              </div>
              <Link
                href="/m/royal-dhaba?src=qr"
                target="_blank"
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-zinc-900 hover:text-red-800"
              >
                Open Public Menu
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-white p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    SaaS Portals
                  </span>
                  <span className="rounded-full bg-zinc-100 border border-zinc-200 px-2.5 py-0.5 text-[11px] font-medium text-zinc-700">
                    Multi-Tenant
                  </span>
                </div>
                <h2 className="mt-3 text-lg font-semibold text-zinc-900">
                  Owner &amp; Super Admin
                </h2>
                <p className="mt-1.5 text-sm text-zinc-600">
                  Manage menus, AI card extraction, draft/publish versions, QR
                  posters, and platform-wide tenant governance.
                </p>
              </div>
              <div className="mt-6 flex items-center gap-4">
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1 text-sm font-medium text-zinc-900 hover:underline"
                >
                  Owner Portal <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  href="/platform-admin/login"
                  className="inline-flex items-center gap-1 text-sm font-medium text-zinc-600 hover:text-zinc-900"
                >
                  Super Admin
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section id="features" className="border-t border-zinc-200 bg-white py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <h2 className="text-2xl font-semibold tracking-tight text-zinc-900">
              Built for modern Indian hospitality
            </h2>
            <p className="mt-2 text-sm text-zinc-600 max-w-xl">
              Everything a restaurant needs to launch, maintain, and measure a
              digital QR menu without touching code.
            </p>
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  icon: Sparkles,
                  title: "AI Menu Card Extraction",
                  desc: "Upload photos of printed menu cards. Extract dish names, ₹ prices, descriptions, and veg/non-veg status into an editable draft.",
                },
                {
                  icon: Palette,
                  title: "Curated Theme Engine",
                  desc: "Switch between Cafe Style and Traditional Indian Style anytime without losing a single menu item or price.",
                },
                {
                  icon: QrCode,
                  title: "Permanent QR Posters",
                  desc: "Download high-res PNG, SVG, or print-ready table posters. Update prices anytime—your printed QR code never changes.",
                },
                {
                  icon: BarChart3,
                  title: "Guest & QR Analytics",
                  desc: "Track daily visitors, QR-attributed scans, popular dishes, and device breakdown with Free & Pro plan entitlements.",
                },
              ].map((feat) => (
                <div
                  key={feat.title}
                  className="rounded-xl border border-zinc-200 bg-zinc-50/50 p-5"
                >
                  <div className="w-9 h-9 rounded-lg bg-zinc-900 text-white flex items-center justify-center mb-4">
                    <feat.icon className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm font-semibold text-zinc-900">
                    {feat.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-600">
                    {feat.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-zinc-200 bg-white py-6">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500">
          <span>© {new Date().getFullYear()} DARKFOX.IN — Restaurant QR Menu SaaS</span>
          <div className="flex items-center gap-5">
            <Link href="/m/cafe-blue" className="hover:text-zinc-900">
              Cafe Blue Demo
            </Link>
            <Link href="/m/royal-dhaba" className="hover:text-zinc-900">
              Royal Dhaba Demo
            </Link>
            <Link href="/platform-admin/login" className="hover:text-zinc-900">
              Company Admin
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
