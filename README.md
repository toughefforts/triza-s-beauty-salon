# Triza’s Beauty Salon — Official Website

A production-ready Next.js App Router website for **Triza’s Beauty Salon** in Journal Square, Jersey City, New Jersey.

## Technology Stack
- **Framework:** Next.js 15 (App Router), React 19, TypeScript (`strict: true`)
- **Styling:** Tailwind CSS v4 + Warm Editorial Luxury CSS design tokens (`styles/tokens.css`)
- **Typography:** `Cormorant Garamond` (editorial display serif) & `Manrope` (UI/body sans)
- **Motion:** Selective GSAP + ScrollTrigger with `prefers-reduced-motion` support
- **Validation:** Zod + React Hook Form (`/api/contact`, `/book`, `/contact`)
- **SEO:** Server-rendered metadata, `sitemap.xml`, `robots.txt`, and Schema.org JSON-LD (`BeautySalon`, `LocalBusiness`, `Service`, `BreadcrumbList`, `BlogPosting`)

## Project Structure
- `config/business.ts` — Single source of truth for address, phone numbers, hours, booking URLs, and location notes
- `content/services.ts` — 6 service categories and treatment details
- `content/journal.ts` — 6 editorial articles for *The Beauty Edit*
- `content/gallery.ts` — Editorial lookbook items
- `content/reviews.ts` — Verified reputation notes & Google Business Profile link
- `components/` — Modular layout, home, service, booking, contact, and UI components
- `app/` — Complete 20-page sitemap including `/services/[slug]`, `/journal/[slug]`, `/book`, `/contact`, `/locations`, and legal drafts

## Content Management
1. Update phone numbers, opening hours, address, or Square booking URLs in `config/business.ts`.
2. Edit treatments, descriptions, preparation, aftercare, and FAQs in `content/services.ts`.
3. Add or edit journal articles in `content/journal.ts`.

## Unverified Business Details (Confirm Before Launch)
- **Primary Phone Number:** Confirm between `+1 (551) 209-0073` and `+1 (551) 689-7001`.
- **Sunday Hours:** Confirm `10:00 AM – 7:00 PM` Sunday schedule.
- **Passaic Location:** Confirm operational status of `592 Main Avenue, Passaic, NJ 07055` (`+1 (973) 500-4567`).
- **Service Pricing & Durations:** Confirm final menu prices, durations, eyelash offerings, and bridal packages before replacing `"Contact for Pricing"` / `"Request a Consultation"`.
- **Verified Social Profiles:** Add confirmed Instagram/Facebook URLs to `BUSINESS_CONFIG.socials`.
- **Authentic Salon Photography:** Replace stock editorial images in `public/images/` with client-approved salon, staff, and consented before/after photos.
- **Legal Drafts:** Have the salon owner review and approve `/privacy-policy`, `/terms-and-conditions`, and `/booking-policy`.

## Local Development
```bash
npm install
npm run dev
```

## Production Build
```bash
npm run typecheck
npm run build
npm run start
```
