# Triza’s Beauty Salon — Website & Independent Booking Platform

Full-stack beauty salon website, self-hosted appointment booking engine, and **Triza’s Studio Manager** admin dashboard built for **Triza’s Beauty Salon** in Journal Square, Jersey City, New Jersey.

Every appointment, customer record, staff schedule, service item, notification, and CMS block runs on **PostgreSQL** and **Prisma ORM** with no third-party booking widgets or external scheduling APIs.

> Deploying to Render? Follow the complete step-by-step instructions in [RENDER_DEPLOYMENT.md](RENDER_DEPLOYMENT.md).

---

## Features

- **Public Website**: Editorial homepage with session-scoped intro sequence, 6-slide progressive hero portraits, service catalog pages (`/services`, `/services/[slug]`), gallery (`/gallery`), reviews (`/reviews`), magazine-style journal (`/journal`, `/journal/[slug]`), locations, contact, and policy pages.
- **Independent Booking System (`/book`)**:
  - 5-step interactive workflow: Service selection → Specialist → Calendar & Time Slots → Details → Review & Confirm.
  - Database-backed real-time staff/seat capacity (`green` available, `amber` limited, `red` fully booked, `gray` closed/past/holiday) with error/retry states.
  - Temporary slot holds, idempotent booking confirmation, waitlist signup, token-based reschedule/cancel (`/book/manage`), and RFC 5545 `.ics` calendar downloads.
  - Automatic `America/New_York` (EST/EDT) daylight saving time handling.
- **Triza’s Studio Manager (`/admin`)**:
  - Protected light-theme dashboard for overview metrics, live salon status, walk-ins, appointments, customers, staff, resources, services/categories with image uploads, CMS, reviews, articles, SEO settings, real-time notifications (SSE), audit logs, CSV exports, and private JSON snapshots.
- **Performance & SEO**: Progressive hero image loading, idle + hover/focus/touch route prefetching, SSR catalog preloading on `/book`, short-TTL server caching with immediate invalidation, `next/font/google` (`Cormorant_Garamond`, `Manrope`), AVIF/WebP image optimization, `sitemap.xml`, `robots.txt`, and JSON-LD (`BeautySalon`, `LocalBusiness`, `WebSite`, `Service`, `BreadcrumbList`, `BlogPosting`).

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js `15.5.x` (App Router), React `19`, TypeScript `5.8` (strict) |
| Styling & Icons | Tailwind CSS `4`, CSS tokens (`styles/tokens.css`), `lucide-react` |
| Animation | GSAP `3.12` + `ScrollTrigger` |
| Forms & Validation | `react-hook-form`, `@hookform/resolvers`, `zod` |
| Database & ORM | PostgreSQL (`pg`), Prisma ORM `7.10` (`@prisma/adapter-pg`) |
| Local Dev DB | `embedded-postgres` (persistent cluster in `.pgdata/`) |
| Media Processing | `sharp` (WebP re-encoding & optimization) |
| Testing | Vitest `4` (`config/vitest.config.ts`) |
| Deployment | Render (`render.yaml`, [RENDER_DEPLOYMENT.md](RENDER_DEPLOYMENT.md)) or Docker (`docker/`) |

---

## System Requirements

- **Node.js**: `>=20.19.0 <26` (Node 22 LTS recommended for production)
- **npm**: v10+
- **PostgreSQL**: v16+ (or automatic embedded local PostgreSQL via `npm run dev`)

---

## Installation

```bash
npm install
npx prisma generate
```

---

## Environment Configuration

Copy `.env.example` to `.env`:

```powershell
Copy-Item .env.example .env
```

Generate a cryptographically random `SESSION_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `SESSION_SECRET` | Yes (prod) | 32+ byte secret for HMAC session hashing (fails closed in production if missing) |
| `NEXT_PUBLIC_SITE_URL` | Yes | Canonical public URL for metadata, sitemap, and CSRF origin checks |
| `BACKUP_DIR` | No | Optional private directory path for admin JSON snapshots (defaults to `./backups`) |
| `SMTP_HOST` / `PORT` / `USER` / `PASS` / `FROM` | No | Optional SMTP configuration |
| `NEXT_PUBLIC_GA4_ID` / `NEXT_PUBLIC_GTM_ID` | No | Optional analytics identifiers |

---

## Database Setup & Migrations

```bash
npm run db:local       # Start persistent local embedded PostgreSQL (.pgdata/)
npm run db:migrate     # Apply Prisma migrations safely (prisma migrate deploy)
npm run db:seed        # Local seed (loads .env)
npm run db:seed:prod   # Production/Render seed (uses process env vars directly)
npx prisma validate    # Validate Prisma schema
```

On Windows, you can also start local PostgreSQL silently in the background:

```powershell
wscript scripts\start-postgres-background.vbs
```

---

## Administrator Setup

Create or update the initial owner account securely:

```bash
node scripts/create-admin.mjs
```

Prompts for Full Name, Email, and Password (min 12 characters). Access the dashboard at `/admin`.

---

## Development & Production Commands

```bash
npm run dev           # Starts local PostgreSQL automatically (if stopped) + next dev
npm run dev:next      # Starts next dev only (when PostgreSQL is already running)
npm run build         # Production Next.js build
npm run build:render  # prisma generate + next build (used on Render)
npm run start         # Start production server (honors PORT env var)
npm test              # Run Vitest unit suite (config/vitest.config.ts)
npm run typecheck     # Run tsc --noEmit
npm audit --omit=dev  # Production dependency security audit
```

---

## Folder Structure

```text
├── app/                # Next.js App Router pages, layouts, API routes (/api/health, /api/booking, /api/admin)
├── components/         # UI modules (admin, booking, contact, gallery, home, intro, journal, layout, services, ui)
├── config/             # business.ts configuration & vitest.config.ts
├── content/            # Typed salon service, gallery, journal, and review content
├── docker/             # Dockerfile & docker-compose.yml
├── lib/                # db.ts, security.ts, schema.ts, seo.ts, analytics.ts
│   └── booking/        # auth, availability-engine, booking-service, catalog-cache, events, ics, timezone
├── prisma/             # schema.prisma, migrations, and seed.ts
├── public/images/      # Brand assets (logo, favicon) and categorized WebP salon photography
├── scripts/            # dev-with-db.mjs, local-postgres.mjs, create-admin.mjs, backup/restore scripts
├── styles/             # Design token CSS variables
├── tests/              # Vitest unit tests (booking, security)
├── types/              # Shared TypeScript interfaces
├── middleware.ts       # Edge CSRF origin checks & admin no-store / noindex headers
├── next.config.ts      # CSP, security headers, AVIF/WebP image cache settings
└── render.yaml         # Render Blueprint (Web Service + Postgres + Persistent Disk)
```

---

## Security Features

- **Authentication & Sessions**: `scrypt` password hashing with random salt and `crypto.timingSafeEqual`, database-backed sessions, `HttpOnly` + `SameSite=Lax` + production `Secure` cookies, account lockout after repeated failed logins, and mandatory `SESSION_SECRET` in production.
- **Authorization & Edge Guards**: Independent `getAuthenticatedUser(allowedRoles)` checks on all privileged `/api/admin/**` routes, plus `middleware.ts` same-origin checks on mutating `/api/*` requests and `no-store` / `X-Robots-Tag: noindex, nofollow, noarchive` on `/admin/*` and `/api/admin/*`.
- **Input, Upload & Export Protection**: Zod validation, bounded sliding-window rate limiting with `Retry-After` headers across auth/booking/contact endpoints, magic-byte validation + mandatory `sharp` WebP re-encoding + path-containment checks on uploads/deletes, CSV formula-injection neutralization, and `.ics` CRLF sanitization.
- **Headers**: Production `Content-Security-Policy` (no `'unsafe-eval'`), `Strict-Transport-Security`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, `Cross-Origin-Resource-Policy`, and `poweredByHeader: false`.

---

## Database Backup & Recovery

- **Local Scripts**: `scripts/backup-db.ps1` and `scripts/restore-db.ps1`.
- **In-App Snapshots**: Owners can export JSON snapshots to `./backups` (or `BACKUP_DIR`) with `mode: 0o600` (owner-only permissions, excluded from Git).
- **Render Production**: Paid Render Postgres plans provide automatic Point-in-Time Recovery (PITR) backups; see [RENDER_DEPLOYMENT.md](RENDER_DEPLOYMENT.md#step-24--configure-database-backups).

---

## Deployment

See **[RENDER_DEPLOYMENT.md](RENDER_DEPLOYMENT.md)** for the full 25-step Render deployment guide (PostgreSQL setup, Web Service configuration, environment variables, migrations, seeding, Persistent Disk for uploads, custom domain/HTTPS, and verification).

---

## Credits

Built for **Triza’s Beauty Salon** — Journal Square, Jersey City, New Jersey, USA.
