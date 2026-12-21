# DARKFOX.IN — Premium Restaurant QR Menu SaaS Platform

DARKFOX.IN is a multi-tenant restaurant digital menu and QR code management SaaS platform built with **Next.js (App Router)**, **React**, **TypeScript**, **Tailwind CSS**, **Recharts**, and **Supabase PostgreSQL + RLS** (with an automatic **Local Demo Mode** when Supabase credentials are not configured).

---

## Architecture: Three Distinct Experiences

1. **Company Super Admin (`/platform-admin/*`)**
   - Separate authentication (`/platform-admin/login`) and dark control-plane shell.
   - Platform-wide KPIs, visitor & registration charts, subscription mix, searchable/paginated restaurant directory, 6-tab restaurant inspector, account suspension/reactivation, and immutable audit logs.
2. **Restaurant Owner Dashboard (`/dashboard/*`)**
   - Self-serve signup (`/signup`) & login (`/login`) with automatic slug generation and starter categories.
   - Overview metrics & 7d/30d visitor charts, Menu & Category editors, AI Menu Card Photo Extraction (`/dashboard/menu/upload`), Banner Management, Appearance & Themes (`/dashboard/appearance`), Restaurant Profile, Permanent QR Code & Printable Poster (`/dashboard/qr-code`), Free vs Pro Analytics (`/dashboard/analytics`), and Draft/Publish versioning.
3. **Public Customer Menu Website (`/m/[restaurant-slug]`)**
   - No login required, mobile-first, zero dashboard/admin leakage.
   - Dynamically renders the restaurant's published snapshot in **Cafe Style** or **Traditional Indian Style** theme with instant search, Veg-only filter, sticky category navigation, dish detail modal, and anonymous session/QR-scan analytics.

---

## Folder Structure

```text
darkfox-in/
├── .env.example
├── supabase/
│   └── migrations/
│       └── 001_initial_schema.sql      # All 19 PostgreSQL tables, indexes & RLS policies
└── src/
    ├── middleware.ts                   # Route protection for /dashboard/* & /platform-admin/*
    ├── app/
    │   ├── page.tsx                    # DARKFOX.IN SaaS landing page
    │   ├── signup/page.tsx             # Restaurant owner self-serve registration
    │   ├── login/page.tsx              # Restaurant owner sign-in (with 1-click demo accounts)
    │   ├── m/[slug]/page.tsx           # Public customer QR menu route
    │   ├── dashboard/                  # Restaurant Owner Dashboard routes
    │   │   ├── layout.tsx
    │   │   ├── page.tsx                # Overview
    │   │   ├── menu/                   # Menu editor, categories, AI photo upload
    │   │   ├── banners/
    │   │   ├── appearance/
    │   │   ├── profile/
    │   │   ├── qr-code/
    │   │   ├── analytics/
    │   │   └── settings/
    │   ├── platform-admin/             # Company Super Admin routes
    │   │   ├── login/page.tsx
    │   │   └── (protected)/            # Protected admin shell + dashboard, restaurants, analytics, etc.
    │   └── api/
    │       ├── auth/                   # Owner signup, login, logout
    │       ├── owner/                  # Tenant-isolated owner APIs (menu, ocr, qr, analytics, publish)
    │       ├── public/                 # Rate-limited public menu & analytics ingestion
    │       └── admin/                  # Super Admin auth, overview, restaurants, audit logs
    ├── components/
    │   ├── brand/DarkfoxLogo.tsx
    │   ├── ui/                         # Card, Badge, Button primitives
    │   ├── dashboard/OwnerShell.tsx
    │   ├── admin/AdminShell.tsx
    │   └── menu-themes/                # PublicMenuClient, CafeTheme, IndianTheme
    └── lib/
        ├── types.ts                    # Shared TypeScript interfaces
        ├── auth.ts                     # HMAC-SHA256 signed cookies & scrypt password hashing
        ├── rate-limit.ts               # Sliding-window rate limiter
        ├── seed.ts                     # Reproducible demo seed (Cafe Blue, Royal Dhaba, Urban Coffee)
        ├── repository/index.ts         # Data repository & persistence layer
        └── supabase/                   # Browser & server-only Supabase clients
```

---

## Environment Setup

1. Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
2. Fill in `NEXT_PUBLIC_APP_URL` (defaults to `http://localhost:3000`).
3. *(Optional)* Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` for Supabase, and `OPENAI_API_KEY` for live Vision OCR extraction.
   - When omitted, Darkfox automatically runs in **Local Demo Mode** (persisted to `.data/darkfox-db.json`) with **Demo Extraction Mode** clearly labeled in the AI Menu Upload UI.

---

## Database Setup (Supabase)

Run the SQL migration in `supabase/migrations/001_initial_schema.sql` against your Supabase PostgreSQL instance via the Supabase SQL Editor or CLI:

```bash
supabase db push
```

---

## Running Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Demo Accounts

### Restaurant Owners (`/login`)
- **Cafe Blue** (Pro Plan • Cafe Style): `cafeblue@darkfox.in` / `Demo@1234`
- **Royal Dhaba** (Free Plan • Traditional Indian Style): `royaldhaba@darkfox.in` / `Demo@1234`
- **Urban Coffee** (Pro Plan • Cafe Style): `urbancoffee@darkfox.in` / `Demo@1234`

### Company Super Admin (`/platform-admin/login`)
- **Super Admin**: `admin@darkfox.in` / `DarkfoxAdmin!2026`

### Public Customer Menus
- `/m/cafe-blue`
- `/m/royal-dhaba`
- `/m/urban-coffee`

---

## Deployment (Vercel + Supabase)

1. Push the repository to GitHub/GitLab.
2. Import into Vercel and configure all variables from `.env.example` in **Project Settings → Environment Variables**.
3. Ensure `SUPABASE_SERVICE_ROLE_KEY`, `AUTH_SESSION_SECRET`, and `OPENAI_API_KEY` are never prefixed with `NEXT_PUBLIC_`.
4. Deploy.
