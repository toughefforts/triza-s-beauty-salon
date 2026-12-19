# Render Deployment Guide — Triza’s Beauty Salon

Step-by-step production deployment instructions for hosting the **Triza’s Beauty Salon** website, independent PostgreSQL booking system, and **Triza’s Studio Manager** admin panel on [Render](https://render.com).

> **Important Plan Notes (Read Before Starting)**
> - **Free Web Service** spins down after **15 minutes of inactivity** (~1 minute cold start) and does **not** support Persistent Disks. Use **Starter** (or higher) so booking/admin endpoints stay always-on and uploaded media persists across redeploys.
> - **Free PostgreSQL** databases expire after **30 days** (14-day grace period before deletion) and include **no backups or Point-in-Time Recovery (PITR)**. Use a paid Render Postgres plan (such as **`basic-256mb`** or higher) for live salon operations.
> - Recommended Region: **Virginia (US East)** — closest Render region to Jersey City, New Jersey.

---

## Step 1 — Prepare the Project for GitHub

1. Confirm sensitive files are NOT tracked by Git:
   ```powershell
   git status
   git ls-files | Select-String "\.env$"
   ```
   `.env`, `.pgdata/`, `backups/`, and `public/uploads/media/*` are ignored by `.gitignore`. Only `.env.example` should be committed.
2. Verify the project passes checks locally:
   ```powershell
   npm run typecheck
   npm test
   npx prisma validate
   ```

---

## Step 2 — Create and Upload the GitHub Repository

1. Open [https://github.com/new](https://github.com/new).
2. Set **Repository name** (e.g., `trizas-beauty-salon`).
3. Select **Private** (recommended for client salon codebases).
4. Leave **Add a README**, **.gitignore**, and **License** unchecked (already in this project).
5. Click **Create repository**.
6. Push your local code from `c:\Users\sachi\Desktop\TBS`:
   ```powershell
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git branch -M main
   git push -u origin main
   ```

---

## Step 3 — Create a PostgreSQL Database on Render

*(Skip Steps 3–5 if you deploy via the included `render.yaml` Blueprint: **Dashboard → New + → Blueprint → Connect repo → Apply**.)*

1. Log in to [https://dashboard.render.com](https://dashboard.render.com).
2. Click **New +** (top right) → **PostgreSQL**.
3. Configure:
   - **Name**: `trizas-postgres`
   - **Database**: `trizas_salon`
   - **User**: `trizas_admin`
   - **Region**: `Virginia (US East)`
   - **PostgreSQL Version**: `16`
   - **Instance Type**: `Basic-256mb` (or higher; **do not** use Free for live customer appointments).
4. Click **Create Database**.
5. Wait until status reads **Available**.

---

## Step 4 — Copy Database Connection Details

1. Open `trizas-postgres` in the Render Dashboard.
2. Under **Connections**, copy the **Internal Database URL** (starts with `postgresql://...`).
   - Use the **Internal** URL for the Render Web Service (private network, lower latency, no public exposure).
   - Keep the **External Database URL** only for local tools or manual backups if needed.

---

## Step 5 — Create a Render Web Service

1. Click **New +** → **Web Service**.
2. Select **Build and deploy from a Git repository** → **Next**.

---

## Step 6 — Connect the GitHub Repository

1. Click **Connect account** (if GitHub is not connected yet) and authorize Render for the `trizas-beauty-salon` repository.
2. Click **Connect** next to your repository.

---

## Step 7 — Select Runtime and Service Plan

1. **Name**: `trizas-beauty-salon`
2. **Region**: `Virginia (US East)` (must match `trizas-postgres`).
3. **Branch**: `main`
4. **Language / Runtime**: `Node`
5. **Instance Type**: `Starter` (always-on, supports Persistent Disks; recommended minimum for real booking traffic).

---

## Step 8 — Configure Root Directory

- Leave **Root Directory** blank (repository root contains `package.json`, `next.config.ts`, `prisma/`, and `app/`).

---

## Step 9 — Configure Build Command

Enter:
```bash
npm ci && npm run build:render
```
`npm run build:render` runs `npx prisma generate && next build`.

---

## Step 10 — Configure Start Command

Enter:
```bash
npm run start
```
Next.js reads Render's injected `PORT` environment variable automatically.

Under **Advanced**:
- **Health Check Path**: `/api/health`

---

## Step 11 — Add Required Environment Variables

Under **Environment Variables**, click **Add Environment Variable** for each key:

| Key | Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `NODE_VERSION` | `22.14.0` |
| `DATABASE_URL` | Paste **Internal Database URL** from Step 4 |
| `SESSION_SECRET` | Paste random 64-hex string generated in Step 12 |
| `NEXT_PUBLIC_SITE_URL` | Your live HTTPS URL (e.g., `https://trizasbeautysalon.com`) — initially `https://trizas-beauty-salon.onrender.com` until custom domain is active |

Optional variables (leave unset if unused):
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`
- `NEXT_PUBLIC_GA4_ID`, `NEXT_PUBLIC_GTM_ID`

---

## Step 12 — Generate Secure Production Secrets

Generate a fresh 32-byte (64 hex character) `SESSION_SECRET` locally or in Render:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```
Paste the output into `SESSION_SECRET` in Render. **Never** reuse a dev secret or commit it to GitHub.

Click **Deploy Web Service** and wait for the first build to complete.

---

## Step 13 — Apply Prisma Database Migrations Safely

1. In the Render Dashboard, open **trizas-beauty-salon** → **Shell** (left sidebar).
2. Run:
   ```bash
   npm run db:migrate
   ```
   This executes `prisma migrate deploy` (safe, forward-only, non-destructive — **never** run `prisma migrate reset` or `prisma db push --force-reset` in production).

---

## Step 14 — Initialize Required Business Records

In the same Render **Shell**, seed the default business, location, operating hours, categories, services, and resources idempotently:
```bash
npm run db:seed:prod
```
*(Uses `tsx prisma/seed.ts` without requiring a `.env` file on disk.)*

> Existing confirmed appointments and customer records are preserved by `upsert` logic. Review seeded provisional prices/hours in `/admin` immediately after login.

---

## Step 15 — Create the Initial Administrator Account

In the Render **Shell**, run:
```bash
node scripts/create-admin.mjs
```
Enter when prompted:
- **Admin Full Name**
- **Admin Email**
- **Admin Password** (minimum 12 characters; strong unique password)

---

## Step 16 — Configure Persistent Storage for Uploaded Media

Render containers use ephemeral filesystems that reset on every redeploy unless a Persistent Disk is attached.

1. Open **trizas-beauty-salon** → **Disks** (left sidebar).
2. Click **Add Disk**:
   - **Name**: `trizas-uploads`
   - **Mount Path**: `/opt/render/project/src/public/uploads`
   - **Size**: `1 GB` (expandable later)
3. Click **Save**. Render automatically triggers a redeploy with the disk mounted so admin-uploaded images saved in `public/uploads/media/` persist across deployments.

*(Note: Paid Web Service plan is required for Persistent Disks. Do **not** mount `backups/` inside `public/uploads`.)*

---

## Step 17 — Configure Notifications & Background Jobs

- **Real-Time Admin Notifications**: Built directly into the Next.js Node.js process via Server-Sent Events (`/api/admin/notifications/stream`) and PostgreSQL `Notification` records — **no separate worker service is required**.
- **Important Scaling Note**: Because the internal EventEmitter and short-TTL caches (`availability`, `bookingContext`, `catalog`, `rateLimit`) are in-process, keep **Instances = 1** (default on Starter) for consistent real-time SSE delivery and cache invalidation.
- If you later schedule periodic `pg_dump` backups or reminder scripts, create a Render **Cron Job** (**New + → Cron Job**) pointing to the same repository and `DATABASE_URL`.

---

## Step 18 — Configure Automatic Deployment

1. Open **trizas-beauty-salon** → **Settings** → **Build & Deploy**.
2. Set **Auto-Deploy** to **Yes** (`On Commit`).
3. Every push to `main` automatically rebuilds and restarts the service.
4. Whenever a future commit adds a new Prisma migration under `prisma/migrations/`, run `npm run db:migrate` in Render Shell (or update Build Command to `npm ci && npm run db:migrate && npm run build:render`).

---

## Step 19 — Add a Custom Domain

1. Open **trizas-beauty-salon** → **Settings** → **Custom Domains**.
2. Click **Add Custom Domain**.
3. Enter `trizasbeautysalon.com` (and optionally `www.trizasbeautysalon.com`) → **Save**.
4. Render displays the exact DNS records to create.

---

## Step 20 — Configure DNS and Verify HTTPS

1. Log in to your domain registrar's DNS panel.
2. Add the records shown by Render:
   - Root domain (`@`): **A** record pointing to Render's provided IP (or **ALIAS/ANAME** if supported).
   - Subdomain (`www`): **CNAME** record pointing to `trizas-beauty-salon.onrender.com`.
3. Return to Render **Custom Domains** and click **Verify**.
4. Render automatically provisions and renews free TLS/HTTPS certificates.
5. Once HTTPS is active, update `NEXT_PUBLIC_SITE_URL` in Render **Environment Variables** to `https://trizasbeautysalon.com` and trigger a manual deploy so canonical URLs, `sitemap.xml`, and CSRF origin checks match.

---

## Step 21 — Verify Database Connectivity

Visit:
```text
https://<your-domain>/api/health
```
Expected HTTP `200` JSON response:
```json
{ "status": "ok", "database": "ok" }
```

---

## Step 22 — Verify Booking System and Calendar

1. Open `/book`.
2. Select a service and click **Continue to Specialist** (verify smooth scroll-to-top).
3. Select a specialist (or **Any Available Specialist**) and click **Continue to Date & Time**.
4. Confirm available dates show **green/amber** (never mistakenly all red) and time slots load in **America/New_York** (ET).
5. Book a test appointment only if you intend to immediately cancel it in `/admin`, confirming:
   - Confirmation page loads (`/book/confirmation`) and `.ics` download works.
   - Manage link (`/book/manage`) works.
   - Cancelling restores availability immediately.

---

## Step 23 — Verify Admin Panel and Notifications

1. Open `/admin` — confirm redirect to `/admin/login`.
2. Sign in with the owner credentials created in Step 15.
3. Confirm:
   - Left sidebar displays cleanly in light theme without an independent scrollbar.
   - Switching tabs scrolls main content to the top.
   - Overview metrics, Services, Staff, Customers, CMS, and Notifications load cleanly.
   - Test uploading an image in Services and verify it loads after page reload (saved on Persistent Disk).

---

## Step 24 — Configure Database Backups

1. **Managed Backups (Automatic on Paid Render Postgres)**:
   - Open `trizas-postgres` → **Backups** (or **Recovery**).
   - Render maintains continuous Point-in-Time Recovery (PITR) backups (3 days on Hobby workspaces, 7 days on Pro+).
2. **Manual `pg_dump` Export (Recommended Monthly/Before Major Migrations)**:
   ```bash
   pg_dump "$EXTERNAL_DATABASE_URL" -Fc -f trizas-backup-$(date +%F).dump
   ```
   Store `.dump` files in private encrypted offline storage — never in GitHub or `public/`.

---

## Step 25 — Final Production Verification Checklist

- [ ] `/api/health` returns `200` `{ "status": "ok", "database": "ok" }`.
- [ ] Homepage, `/services`, `/gallery`, `/reviews`, `/journal`, `/about`, `/contact`, and `/book` load over HTTPS with valid favicon (`trizas-beauty-salon-favicon.png`).
- [ ] `/sitemap.xml` and `/robots.txt` serve canonical HTTPS URLs and disallow `/admin/`, `/api/`, `/book/confirmation`, `/book/manage`.
- [ ] Security headers present (`Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`).
- [ ] Provisional operating hours and service prices reviewed and approved inside `/admin`.
- [ ] Google Search Console property verified and `https://<your-domain>/sitemap.xml` submitted.
- [ ] Free-tier plans are NOT used for production database or web service.
