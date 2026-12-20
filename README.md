# Triza’s Beauty Salon

**Live Website:** [https://triza-s-beauty-salon.onrender.com/](https://triza-s-beauty-salon.onrender.com/)

A modern, full-stack luxury beauty salon website, self-hosted appointment booking system, and **Triza’s Studio Manager** administrative dashboard built for **Triza’s Beauty Salon** in Journal Square, Jersey City, New Jersey.

Every appointment, customer record, staff schedule, service catalog item, notification, and CMS block runs directly on **PostgreSQL** and **Prisma ORM**—with zero dependency on third-party booking widgets or external scheduling APIs.

---

## Quick Links

- **Live Website:** [https://triza-s-beauty-salon.onrender.com/](https://triza-s-beauty-salon.onrender.com/)
- **Services Directory:** [https://triza-s-beauty-salon.onrender.com/services](https://triza-s-beauty-salon.onrender.com/services)
- **Online Booking:** [https://triza-s-beauty-salon.onrender.com/book](https://triza-s-beauty-salon.onrender.com/book)
- **Gallery:** [https://triza-s-beauty-salon.onrender.com/gallery](https://triza-s-beauty-salon.onrender.com/gallery)
- **Beauty Journal:** [https://triza-s-beauty-salon.onrender.com/journal](https://triza-s-beauty-salon.onrender.com/journal)
- **Contact:** [https://triza-s-beauty-salon.onrender.com/contact](https://triza-s-beauty-salon.onrender.com/contact)

---

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Folder Structure](#folder-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Database & Prisma Commands](#database--prisma-commands)
- [Administrator Setup](#administrator-setup)
- [Available Scripts](#available-scripts)
- [Security Features](#security-features)
- [SEO & Performance](#seo--performance)
- [Backup & Recovery](#backup--recovery)
- [Testing](#testing)
- [Credits](#credits)

---

## Overview

Triza’s Beauty Salon (`3000 John F. Kennedy Blvd, Third Floor, Suite 315/315B, Jersey City, NJ 07306`) serves women and men with personalized hair care, eyebrow threading, facials & skin care, nail care, waxing & body care, and makeup & occasion styling.

The application consists of three integrated systems:

1. **Public Editorial Website** — Multi-page salon storefront featuring services, gallery, customer reviews, magazine-style beauty journal, locations, contact form, and legal/policy pages.
2. **Independent Appointment Booking (`/book`)** — Five-step scheduling workflow backed by PostgreSQL with real-time staff/seat capacity tracking, temporary slot holds, self-service rescheduling/cancellation, and RFC 5545 `.ics` calendar downloads.
3. **Triza’s Studio Manager (`/admin`)** — Protected light-theme admin dashboard for managing appointments, walk-ins, services, unique service photography, staff schedules, resources, customers, CMS content, reviews, articles, SEO settings, real-time notifications, audit logs, CSV exports, and private backups.

---

## Key Features

### Public Website
- Responsive luxury ivory, espresso, and champagne-gold design system.
- Session-scoped cinematic intro sequence (never replays on internal navigation or booking).
- 6-slide progressive hero portraits with distinct GSAP reveal animations and reduced-motion support.
- Service showcase, signature treatment menu, interactive ritual finder, transformation gallery, reviews, and editorial journal (`/journal`, `/journal/[slug]`).
- Automatic scroll-to-top on forward route transitions while preserving back/forward restoration and anchor links.

### Independent Booking System (`/book`)
- 22 database-driven services across 6 categories, each with its own unique, category-matched photograph.
- Multi-service selection with live combined duration and pricing calculations.
- Specialist preference (`Any Available Specialist` or qualified team member).
- Dynamic monthly calendar (`green` available, `amber` limited, `red` fully booked, `gray` closed/past/holiday) with explicit error and retry states.
- Automatic `America/New_York` (EST/EDT) daylight saving time handling.
- Database-backed temporary slot holds, idempotent booking confirmation, waitlist signup, and token-based management (`/book/manage`, `/book/confirmation`).
- Smooth scroll-to-top on each forward Continue step, with inline validation focus when fields are incomplete.

### Triza’s Studio Manager (`/admin`)
- Dashboard overview with live KPIs, 7-day trend chart, and operational salon status.
- Full appointment, walk-in, customer, staff, resource/seat, and waitlist management.
- Complete service & category CRUD with image uploads, grid/table views, archiving, and safe deletion checks.
- Real-time internal notifications via Server-Sent Events (`/api/admin/notifications/stream`).
- CMS content blocks, gallery/media manager, reviews, articles, SEO metadata, CSV export, audit logs, and private JSON snapshots.

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js `15.5.x` (App Router), React `19`, TypeScript `5.8` (`strict`) |
| Styling & Icons | Tailwind CSS `4`, CSS tokens (`styles/tokens.css`), `lucide-react` |
| Animation | GSAP `3.12` + `ScrollTrigger` |
| Forms & Validation | `react-hook-form`, `@hookform/resolvers`, `zod` |
| Database & ORM | PostgreSQL (`pg`), Prisma ORM `7.10` (`@prisma/adapter-pg`) |
| Local Dev DB | `embedded-postgres` (persistent cluster in `.pgdata/`) |
| Media Optimization | `sharp` (server-side WebP re-encoding) |
| Testing | Vitest `4` (`config/vitest.config.ts`) |
| Hosting & Infra | Render (`render.yaml`, Node.js 22 LTS + Managed PostgreSQL 16) / Docker (`docker/`) |

---

## System Architecture

```mermaid
flowchart LR
  Browser["Public / Booking / Admin Browser"] --> MW["Edge Middleware\n(CSRF Same-Origin + Admin No-Store)"]
  MW --> App["Next.js App Router\n(SSR Pages & Route Handlers)"]
  App --> Cache["In-Memory TTL Caches\n(Catalog 30s · Context 30s · Availability 15s · DB Health 5s)"]
  App --> Engine["Availability Engine\n(Half-Open Intervals, Buffers, Staff, Resources, ET/DST)"]
  App --> Auth["Auth & Security\n(scrypt, HttpOnly HMAC Sessions, RBAC, Rate Limit)"]
  App --> Prisma["Prisma ORM + pg Pool"]
  Prisma --> PG[("PostgreSQL\n(Persistent Data + Atomic Transactions)")]
  App --> SSE["Internal EventEmitter\n(Admin Notifications & Availability SSE)"]
```

---

## Folder Structure

```text
├── app/                # Next.js App Router pages, layouts, metadata, sitemap, robots, and API routes
│   ├── admin/          # Studio Manager dashboard & /admin/login
│   ├── api/            # /api/health, /api/contact, /api/booking/*, /api/admin/*
│   ├── book/           # Multi-step booking, /book/confirmation, and /book/manage
│   ├── journal/        # Beauty Journal & dynamic [slug] article pages
│   ├── services/       # Services directory & dynamic [slug] category pages
│   └── (pages)         # about, gallery, reviews, contact, locations, policies
├── components/         # Feature-organized UI components (admin, booking, contact, gallery, home, intro, journal, layout, services, ui)
├── config/             # business.ts configuration & vitest.config.ts
├── content/            # Typed salon catalog, gallery, journal, and review content
├── docker/             # Dockerfile & docker-compose.yml
├── lib/                # db.ts, security.ts, schema.ts, seo.ts, analytics.ts
│   └── booking/        # auth, availability-engine, booking-service, catalog-cache, events, ics, timezone
├── prisma/             # schema.prisma, migrations/, and seed.ts (22 unique-image services)
├── public/images/      # Brand assets (logo, light logo, favicon) and categorized WebP photography (53 files)
├── scripts/            # dev-with-db.mjs, local-postgres.mjs, create-admin.mjs, backup-db.ps1, restore-db.ps1
├── styles/             # Design token CSS variables
├── tests/              # Automated Vitest suites (booking, security)
├── types/              # Shared TypeScript interfaces
├── middleware.ts       # Same-origin CSRF guard & admin no-store / noindex headers
├── next.config.ts      # Security headers, CSP, and image delivery configuration
├── package.json        # Dependencies, Node engine constraint, and scripts
└── render.yaml         # Render Blueprint (Web Service + PostgreSQL 16 + Persistent Disk)
```

---

## Getting Started

### Prerequisites
- **Node.js** `>=20.19.0 <23` (Node 22 LTS recommended)
- **npm** `>=10`
- **PostgreSQL** `>=16` *(optional locally—`npm run dev` starts an embedded PostgreSQL instance automatically)*

### Installation

```bash
git clone https://github.com/toughefforts/triza-s-beauty-salon.git
cd triza-s-beauty-salon
npm install
npx prisma generate
```

Copy `.env.example` to `.env`, configure your local values, and start the app + database in one command:

```powershell
Copy-Item .env.example .env
npm run dev
```

---

## Environment Variables

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string (Internal URL on Render) |
| `SESSION_SECRET` | Yes (prod) | 32+ byte random secret for HMAC session token hashing (fails closed in production if missing) |
| `NEXT_PUBLIC_SITE_URL` | Yes | Public HTTPS base URL used for canonical metadata, `sitemap.xml`, and CSRF origin validation |
| `BACKUP_DIR` | No | Optional private directory path for admin JSON snapshots (defaults to `./backups`) |
| `SMTP_HOST` / `PORT` / `USER` / `PASS` / `FROM` | No | Optional SMTP settings; internal notifications work without SMTP |
| `NEXT_PUBLIC_GA4_ID` / `NEXT_PUBLIC_GTM_ID` | No | Optional analytics identifiers |

Generate a cryptographically random `SESSION_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

> Never commit `.env`, database credentials, or backup files to Git. `.gitignore` excludes `.env`, `.env.*` (except `.env.example`), `.pgdata/`, `backups/`, `tmp/`, and `public/uploads/media/*`.

---

## Database & Prisma Commands

```bash
npm run db:local       # Start persistent local embedded PostgreSQL (.pgdata/)
npm run db:migrate     # Apply version-controlled migrations safely (prisma migrate deploy)
npm run db:seed        # Seed local database (loads .env)
npm run db:seed:prod   # Seed production database (reads process environment variables)
npx prisma validate    # Validate Prisma schema syntax and relations
```

All monetary amounts are stored as exact integer cents (`Int`), all appointment timestamps are stored in UTC and converted to `America/New_York`, and historical `AppointmentItem` rows retain immutable snapshots (`serviceNameSnap`, `durationMinSnap`, `priceCentsSnap`) with `onDelete: Restrict` protecting customer/location/service history.

---

## Administrator Setup

Create or update an owner account securely without storing passwords in source code:

```bash
node scripts/create-admin.mjs
```

The script prompts interactively for Full Name, Email, and Password (minimum 12 characters). Sign in at `/admin` (redirects to `/admin/login` when unauthenticated).

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Automatically starts local PostgreSQL (if stopped) and runs `next dev` |
| `npm run dev:next` | Starts `next dev` only (when PostgreSQL is already running) |
| `npm run build` | Runs `prisma generate && next build` |
| `npm run build:render` | Runs `npx prisma generate && next build` |
| `npm run start` | Starts the production Next.js server (honors `PORT`) |
| `npm test` | Runs Vitest unit tests (`config/vitest.config.ts`) |
| `npm run typecheck` | Runs strict TypeScript validation (`tsc --noEmit`) |

---

## Security Features

- **Authentication & Passwords**: `scrypt` password hashing with random per-user salt and `crypto.timingSafeEqual` verification, database-backed sessions, `HttpOnly` + `SameSite=Lax` + production `Secure` cookies, account lockout after repeated failed attempts, and fail-closed `SESSION_SECRET` validation in production.
- **Authorization & Edge Protection**: Every privileged `/api/admin/**` route enforces server-side `getAuthenticatedUser(allowedRoles)`. `middleware.ts` validates same-origin headers on all mutating `/api/*` requests (CSRF protection) and sets `Cache-Control: no-store` + `X-Robots-Tag: noindex, nofollow, noarchive` on `/admin/*` and `/api/admin/*`.
- **Rate Limiting & Abuse Prevention**: Bounded, auto-pruned sliding-window rate limits with `Retry-After` headers protect login, contact, slot holds, booking confirmation, waitlist, appointment management, and `.ics` download endpoints.
- **Upload & Export Safety**: Magic-byte validation + mandatory `sharp` WebP re-encoding + resolved path-containment checks on media uploads and deletes, CSV formula-injection neutralization, `.ics` CRLF stripping, and sanitized `Content-Disposition` filenames.
- **HTTP Security Headers**: Production `Content-Security-Policy` (no `'unsafe-eval'`), `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, `Cross-Origin-Resource-Policy`, and `poweredByHeader: false`.
- **Health Monitoring**: `GET /api/health` returns database readiness (`200` / `503`) with `Cache-Control: no-store` and no internal details exposed.

---

## SEO & Performance

- **Technical & Local SEO**: Dynamic metadata, canonical URLs, `sitemap.xml`, `robots.txt`, `noindex` on private routes, and JSON-LD structured data (`BeautySalon`, `LocalBusiness`, `WebSite`, `Service`, `BreadcrumbList`, `BlogPosting`).
- **Performance**: Progressive hero portrait loading (only slide `0` at first paint), idle + hover/focus/touch prefetching across all navbar links and service categories, SSR catalog preloading on `/book`, dynamic imports for heavy admin panels, `Promise.all` parallel queries, short-TTL in-memory caching with mutation invalidation, and `next/font/google` (`Cormorant_Garamond`, `Manrope`).
- **Production Media Reliability**: Serves pre-optimized `.webp`/`.png` assets directly (`images.unoptimized: true`) to avoid runtime memory/binary issues on lightweight containers.

---

## Backup & Recovery

- **PowerShell Scripts**: `scripts/backup-db.ps1` and `scripts/restore-db.ps1`
- **Admin Snapshot**: Owners can create structured JSON backups stored in `./backups` (or `BACKUP_DIR`) with `0o600` owner-only file permissions.
- **Managed PostgreSQL**: Production backups and Point-in-Time Recovery (PITR) are managed through Render Postgres on paid plans. Always test restorations against an isolated database.

---

## Testing

```bash
npm test              # Runs unit test suite
npm run typecheck     # Strict TypeScript check
npx prisma validate   # Prisma schema check
npm run build         # Full production build verification
```

Included Vitest suites:
- `tests/booking/availability-engine.test.ts` — 21 tests covering operating hours, Sunday cutoffs, buffers, half-open intervals, multi-service durations, breaks, time off, holidays, 5-seat capacity decrement, holds, EST/EDT DST, single-appointment isolation, and independent service/staff isolation.
- `tests/security/security.test.ts` — 2 tests covering CSV formula-injection neutralization and sliding-window rate limiting.

---

## Credits

Built for **Triza’s Beauty Salon** — Journal Square, Jersey City, New Jersey, USA.
