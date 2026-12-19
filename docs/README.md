# Triza’s Beauty Salon — Website & Independent Booking System

Official website and independent self-hosted appointment booking & salon management system (**Triza’s Studio Manager**) for **Triza’s Beauty Salon** (3000 John F. Kennedy Blvd, Third Floor, Suite 315/315B, Jersey City, NJ 07306).

## Architecture Overview
- **Frontend**: Next.js App Router, React 19, TypeScript, Tailwind CSS, GSAP
- **Backend**: Next.js Route Handlers (`/api/booking/*`, `/api/admin/*`) with Zod validation
- **Database**: PostgreSQL + Prisma ORM (`prisma/schema.prisma`, `prisma/migrations/20261210000000_init/migration.sql` with `btree_gist` exclusion constraints)
- **Time Zone**: `America/New_York` (12-hour AM/PM display, US `MM/DD/YYYY` dates, UTC storage)
- **Payment Model**: Pay at Salon (in-person status recording; no external payment gateway or raw card collection)
- **Zero External Booking Dependencies**: No Square, Dingg, Fresha, Booksy, Google Calendar, Firebase, or Supabase runtime dependencies.

## Self-Hosted Setup (Docker Compose + PostgreSQL)

1. Copy `.env.example` to `.env` and configure strong secrets:
   ```bash
   cp .env.example .env
   ```
   Generate a secure `SESSION_SECRET` (e.g. `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`).

2. Start PostgreSQL and the Next.js application:
   ```bash
   docker compose up -d --build
   ```

3. Apply database migrations, seed provisional salon settings/services, and create the initial Owner account:
   ```bash
   npx prisma migrate deploy
   npx tsx prisma/seed.ts
   node scripts/create-admin.mjs
   ```

## Local Development Without Docker

1. Ensure PostgreSQL 15+ is running locally and `DATABASE_URL` is set in `.env`.
2. Run:
   ```bash
   npm install
   npx prisma generate
   npx prisma migrate deploy
   npx tsx prisma/seed.ts
   node scripts/create-admin.mjs
   npm run dev
   ```

## Validation Commands
```bash
npm test         # Vitest availability & timezone suite
npm run typecheck
npm run lint
npm run build
```

## Backup & Restore (Windows PowerShell)
- Backup: `powershell -ExecutionPolicy Bypass -File scripts/backup-db.ps1`
- Restore: `powershell -ExecutionPolicy Bypass -File scripts/restore-db.ps1 -BackupFile <path-to-dump>`

## Owner Approvals Required Before Enabling Public Online Booking
Public online self-booking (`BusinessSettings.publicBookingEnabled`) defaults to `false` until the salon owner signs into `/admin` (**Triza’s Studio Manager**) to:
1. Confirm operating hours (`hoursProvisional`) and holiday closures.
2. Add and approve genuine staff members and their weekly shifts/breaks.
3. Review provisional service prices/durations (from `dingg.app`) and publish any draft services.
4. Import existing future appointments via `/api/admin/export` (CSV/JSON import) and toggle `publicBookingEnabled = true`.
