<div align="center">

<br />

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/trizas-readme-logo.png" />
  <source media="(prefers-color-scheme: light)" srcset="public/images/brand/trizas-beauty-salon-logo.png" />
  <img src=".github/assets/trizas-readme-logo.png" alt="Triza’s Beauty Salon" width="280" />
</picture>

### *Beauty, Refined. Confidence, Redefined.*

Full-stack luxury beauty salon website, self-hosted appointment booking engine, and **Triza’s Studio Manager** admin platform for **Triza’s Beauty Salon** — Journal Square, Jersey City, New Jersey.

<br />

<a href="https://triza-s-beauty-salon.onrender.com/" target="_blank" rel="noopener noreferrer"><img src="https://img.shields.io/badge/LIVE_WEBSITE-49260F?style=for-the-badge&logo=googlechrome&logoColor=F9F6F0" alt="Live Website" /></a>
<a href="https://triza-s-beauty-salon.onrender.com/book" target="_blank" rel="noopener noreferrer"><img src="https://img.shields.io/badge/BOOK_APPOINTMENT-C9974D?style=for-the-badge&logo=calendar&logoColor=49260F" alt="Book Appointment" /></a>
<a href="https://triza-s-beauty-salon.onrender.com/services" target="_blank" rel="noopener noreferrer"><img src="https://img.shields.io/badge/SERVICES-49260F?style=for-the-badge&logoColor=F9F6F0" alt="Services" /></a>
<a href="https://triza-s-beauty-salon.onrender.com/gallery" target="_blank" rel="noopener noreferrer"><img src="https://img.shields.io/badge/GALLERY-E7D8CB?style=for-the-badge&logoColor=49260F" alt="Gallery" /></a>
<a href="https://triza-s-beauty-salon.onrender.com/journal" target="_blank" rel="noopener noreferrer"><img src="https://img.shields.io/badge/BEAUTY_JOURNAL-49260F?style=for-the-badge&logoColor=F9F6F0" alt="Beauty Journal" /></a>
<a href="https://triza-s-beauty-salon.onrender.com/contact" target="_blank" rel="noopener noreferrer"><img src="https://img.shields.io/badge/CONTACT-C9974D?style=for-the-badge&logoColor=49260F" alt="Contact" /></a>

<br />

![Next.js 15](https://img.shields.io/badge/Next.js-15.5-24201D?style=flat-square&logo=nextdotjs&logoColor=F9F6F0)
![React 19](https://img.shields.io/badge/React-19-49260F?style=flat-square&logo=react&logoColor=C9974D)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-24201D?style=flat-square&logo=typescript&logoColor=F9F6F0)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-49260F?style=flat-square&logo=tailwindcss&logoColor=C9974D)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-24201D?style=flat-square&logo=postgresql&logoColor=F9F6F0)
![Prisma](https://img.shields.io/badge/Prisma-7.10-49260F?style=flat-square&logo=prisma&logoColor=C9974D)
![GSAP](https://img.shields.io/badge/GSAP-3.12-24201D?style=flat-square&logo=greensock&logoColor=C9974D)
![Render](https://img.shields.io/badge/Hosted_on-Render-49260F?style=flat-square&logo=render&logoColor=F9F6F0)

<br />

**[Overview](#-overview)** · **[Features](#-key-features)** · **[Architecture](#-system-architecture)** · **[Setup](#-getting-started)** · **[Security](#-security)** · **[Testing](#-testing)**

</div>

---

## ✨ Overview

**Triza’s Beauty Salon** (`3000 John F. Kennedy Blvd, Third Floor, Suite 315/315B, Jersey City, NJ 07306`) offers personalized hair care, eyebrow threading, facials & skin care, nail care, waxing & body care, and makeup & occasion styling for women and men.

Every appointment, customer record, staff schedule, service item, notification, and CMS block runs directly on **PostgreSQL** and **Prisma ORM** — completely independent of third-party booking widgets or external scheduling APIs.

<table>
  <tr>
    <td width="33%" valign="top">
      <h3>🌐 Editorial Website</h3>
      <p>Multi-page luxury storefront with session-scoped intro sequence, 6-slide progressive hero portraits, service directory, gallery, reviews, and magazine-style beauty journal.</p>
    </td>
    <td width="33%" valign="top">
      <h3>📅 Independent Booking</h3>
      <p>5-step scheduling flow backed by PostgreSQL with 22 unique-image services, live staff/seat capacity, temporary slot holds, ET/DST handling, and <code>.ics</code> downloads.</p>
    </td>
    <td width="33%" valign="top">
      <h3>🛠️ Studio Manager</h3>
      <p>Protected light-theme <code>/admin</code> dashboard for appointments, walk-ins, services, media uploads, staff, resources, CMS, SEO, real-time SSE notifications, and backups.</p>
    </td>
  </tr>
</table>

---

## 🎨 Key Features

| Area | Highlights |
| --- | --- |
| **Public Experience** | Warm ivory, espresso & champagne-gold design system · 6-slide GSAP hero transitions · reduced-motion support · automatic scroll-to-top on route changes |
| **Booking Engine** | 22 services across 6 categories, each with its own unique image · multi-service duration/price totals · `green`/`amber`/`red`/`gray` live calendar · retryable error states · waitlist & self-service `/book/manage` |
| **Studio Manager** | Live KPI overview & 7-day trend · full CRUD for services, categories, staff, seats & customers · WebP image uploads via `sharp` · real-time SSE notifications · audit logs, CSV export & JSON snapshots |
| **Performance** | Progressive hero image loading · idle + hover/focus/touch prefetching across all navbar links · SSR catalog preloading on `/book` · dynamic imports for heavy admin panels · short-TTL server caches with mutation invalidation |
| **SEO** | Dynamic metadata, canonical URLs, `sitemap.xml`, `robots.txt`, private-route `noindex`, and JSON-LD (`BeautySalon`, `LocalBusiness`, `WebSite`, `Service`, `BreadcrumbList`, `BlogPosting`) |

---

## 🏗 System Architecture

```mermaid
flowchart LR
  Browser["Public / Booking / Admin Browser"] --> MW["Edge Middleware\nCSRF Same-Origin + Admin No-Store"]
  MW --> App["Next.js App Router\nSSR Pages & Route Handlers"]
  App --> Cache["In-Memory TTL Caches\nCatalog 30s · Context 30s · Availability 15s · DB Health 5s"]
  App --> Engine["Availability Engine\nIntervals, Buffers, Staff, Resources, ET/DST"]
  App --> Auth["Auth & Security\nscrypt, HttpOnly HMAC Sessions, RBAC, Rate Limit"]
  App --> Prisma["Prisma ORM + pg Pool"]
  Prisma --> PG[("PostgreSQL\nPersistent Data + Atomic Transactions")]
  App --> SSE["Internal EventEmitter\nAdmin Notifications & Availability SSE"]
```

---

## 🧰 Technology Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | Next.js `15.5` (App Router), React `19`, TypeScript `5.8` (`strict`) |
| **Styling & Motion** | Tailwind CSS `4`, CSS tokens (`styles/tokens.css`), `lucide-react`, GSAP `3.12` + `ScrollTrigger` |
| **Forms & Validation** | `react-hook-form`, `@hookform/resolvers`, `zod` |
| **Backend & Database** | PostgreSQL `16` (`pg`), Prisma ORM `7.10` (`@prisma/adapter-pg`), `sharp` |
| **Local Dev DB** | `embedded-postgres` (persistent cluster in `.pgdata/`) |
| **Testing & Hosting** | Vitest `4` (`config/vitest.config.ts`) · Render (`render.yaml`) · Docker (`docker/`) |

---

## 🚀 Getting Started

```bash
git clone https://github.com/toughefforts/triza-s-beauty-salon.git
cd triza-s-beauty-salon
npm install
npx prisma generate
```

Copy `.env.example` to `.env`, set your local values, and launch **both PostgreSQL and Next.js** with one command:

```powershell
Copy-Item .env.example .env
npm run dev
```

<details>
<summary><b>📁 Folder Structure</b></summary>

```text
├── app/                # Next.js App Router pages, layouts, metadata, sitemap, robots & API routes
│   ├── admin/          # Studio Manager dashboard & /admin/login
│   ├── api/            # /api/health, /api/contact, /api/booking/*, /api/admin/*
│   ├── book/           # Multi-step booking, /book/confirmation & /book/manage
│   ├── journal/        # Beauty Journal & dynamic [slug] article pages
│   ├── services/       # Services directory & dynamic [slug] category pages
│   └── (pages)         # about, gallery, reviews, contact, locations, policies
├── components/         # Feature UI modules (admin, booking, contact, gallery, home, intro, journal, layout, services, ui)
├── config/             # business.ts & vitest.config.ts
├── content/            # Typed salon service, gallery, journal & review content
├── docker/             # Dockerfile & docker-compose.yml
├── lib/                # db.ts, security.ts, schema.ts, seo.ts, analytics.ts & lib/booking/*
├── prisma/             # schema.prisma, migrations/ & seed.ts (22 unique-image services)
├── public/images/      # Brand assets (logo, light logo, favicon) & categorized WebP photography (53 files)
├── scripts/            # dev-with-db.mjs, local-postgres.mjs, create-admin.mjs, backup-db.ps1, restore-db.ps1
├── styles/             # Design token CSS variables
├── tests/              # Automated Vitest suites (booking, security)
├── types/              # Shared TypeScript interfaces
├── middleware.ts       # Same-origin CSRF guard & admin no-store / noindex headers
├── next.config.ts      # Security headers, CSP & direct image delivery config
├── package.json        # Dependencies, Node engine constraint & scripts
└── render.yaml         # Render Blueprint (Web Service + PostgreSQL 16 + Persistent Disk)
```

</details>

<details>
<summary><b>🔐 Environment Variables</b></summary>

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string (Internal URL on Render) |
| `SESSION_SECRET` | Yes (prod) | 32+ byte random secret for HMAC session hashing (fails closed in production if missing) |
| `NEXT_PUBLIC_SITE_URL` | Yes | Public HTTPS base URL for canonical metadata, `sitemap.xml`, and CSRF origin validation |
| `BACKUP_DIR` | No | Optional private directory path for admin JSON snapshots (defaults to `./backups`) |
| `SMTP_HOST` / `PORT` / `USER` / `PASS` / `FROM` | No | Optional SMTP settings; internal notifications work without SMTP |
| `NEXT_PUBLIC_GA4_ID` / `NEXT_PUBLIC_GTM_ID` | No | Optional analytics identifiers |

Generate a cryptographically random `SESSION_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

</details>

<details>
<summary><b>🗄 Database, Admin & Backup Commands</b></summary>

```bash
npm run db:local                # Start persistent local embedded PostgreSQL (.pgdata/)
npm run db:migrate              # Apply migrations safely (prisma migrate deploy)
npm run db:seed                 # Seed local database (loads .env)
npm run db:seed:prod            # Seed production database (reads process env vars)
npx prisma validate             # Validate Prisma schema syntax and relations
node scripts/create-admin.mjs   # Interactively create/update an OWNER admin account (min 12-char password)
```

- **Local Backup / Restore**: `scripts/backup-db.ps1` and `scripts/restore-db.ps1`
- **Admin Snapshot**: Owners can export JSON backups to `./backups` (or `BACKUP_DIR`) with `0o600` owner-only permissions.
- **Exact Data Integrity**: Prices stored as integer cents (`Int`), timestamps stored in UTC (displayed in `America/New_York`), and historical `AppointmentItem` rows preserve immutable snapshots with `onDelete: Restrict`.

</details>

<details>
<summary><b>📜 Available Scripts</b></summary>

| Command | Description |
| --- | --- |
| `npm run dev` | Starts local PostgreSQL automatically (if stopped) and runs `next dev` |
| `npm run dev:next` | Starts `next dev` only (when PostgreSQL is already running) |
| `npm run build` | Runs `prisma generate && next build` |
| `npm run build:render` | Runs `npx prisma generate && next build` |
| `npm run start` | Starts the production Next.js server (honors `PORT`) |
| `npm test` | Runs Vitest unit tests (`config/vitest.config.ts`) |
| `npm run typecheck` | Runs strict TypeScript validation (`tsc --noEmit`) |

</details>

---

## 🛡 Security

- **Authentication & Sessions**: `scrypt` password hashing with random per-user salt & `crypto.timingSafeEqual`, DB-backed sessions, `HttpOnly` + `SameSite=Lax` + production `Secure` cookies, failed-login lockout, and fail-closed `SESSION_SECRET`.
- **Authorization & Edge Guards**: Independent `getAuthenticatedUser(allowedRoles)` checks on every privileged `/api/admin/**` route, plus `middleware.ts` same-origin CSRF checks on mutating `/api/*` requests and `no-store` / `X-Robots-Tag: noindex, nofollow, noarchive` on `/admin/*` & `/api/admin/*`.
- **Rate Limiting**: Bounded, auto-pruned sliding-window limits with `Retry-After` headers on login, contact, holds, confirm, waitlist, manage, and `.ics` routes.
- **Uploads, Exports & Headers**: Magic-byte validation + mandatory `sharp` WebP re-encoding + path-containment checks, CSV formula-injection neutralization, `.ics` CRLF stripping, production CSP (no `'unsafe-eval'`), HSTS, COOP, CORP, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, and `poweredByHeader: false`.
- **Health Endpoint**: `GET /api/health` returns database readiness (`200` / `503`) with `Cache-Control: no-store`.

---

## 🧪 Testing

```bash
npm test              # 23 unit tests (availability engine + security helpers)
npm run typecheck     # Strict TypeScript validation
npx prisma validate   # Prisma schema check
npm run build         # Full production build verification
```

---

<div align="center">

<br />

**Triza’s Beauty Salon** · Journal Square, Jersey City, New Jersey, USA

<a href="https://triza-s-beauty-salon.onrender.com/" target="_blank" rel="noopener noreferrer"><img src="https://img.shields.io/badge/VISIT_TRIZA'S_BEAUTY_SALON-49260F?style=for-the-badge&logoColor=F9F6F0" alt="Visit Triza’s Beauty Salon" /></a>

</div>
