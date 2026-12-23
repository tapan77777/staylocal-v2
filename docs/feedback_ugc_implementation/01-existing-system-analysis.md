# Existing System Analysis (Baseline: `main` @ `e059fd4`)

> **Document**: `01-existing-system-analysis.md`
> **Status**: Verified from Repository Source Files
> **Last updated**: 2026-12-14

---

## 1. Repository & Branch State

Both prior feature branches (`feature/trek` via PR #1 `b49fd37`, and `feature/adventure` via PR #2 `e059fd4`) are merged into `main` (`e059fd4`). `feature/feedback` branches cleanly from `main` with full access to Tours, Treks, and Adventures.

---

## 2. Verified Technical Stack & Existing Modules

| Area | Current Implementation | Direct Reuse / Integration Impact |
|---|---|---|
| **Framework & Runtime** (`package.json`) | Next.js `16.4.6` (App Router), React `19.2.4`, TypeScript `5`, Prisma `5.22.0` (PostgreSQL), Zod `4.6.7`, Tailwind CSS v4. | Standard App Router + async `params`/`searchParams` + React Server Components. |
| **Authentication** (`lib/auth.ts`) | NextAuth `CredentialsProvider` (JWT, 8-hour session) restricted to `admin` and `editor` roles via `isAdminRole()`. | **Customers do not have accounts or logins.** Feedback & photo uploads must authenticate via single-use, time-bounded invite tokens stored as SHA-256 hashes. |
| **Booking Pipeline** (`prisma/schema.prisma`, `lib/booking-status.ts`, `lib/validation.ts`) | Central `Booking` table serves Tours, Treks (`TrekEnquiry`), and Adventures (`ActivityEnquiry`). Statuses are strictly `['pending', 'confirmed', 'cancelled']`. `Booking.email` defaults to `""` and is optional on enquiry forms. | Adding `'completed'` + `completedAt` + `FeedbackInvite` works uniformly across all 3 product types (`TREK`, `TOUR`, `ACTIVITY`) and legacy trips. Must handle bookings where `email === ""`. |
| **Feedback & Email** | **Not implemented.** Zero `/feedback` pages, zero feedback models, zero email libraries in `package.json`, and `lib/config.ts` holds only display metadata (`brand.email = 'hello@staylocal.in'`). | Requires a lightweight transactional email client (recommended: Resend REST API or SDK) and escaped HTML/plain-text templates. |
| **Image Validation & Processing** (`lib/image-upload.ts`, `lib/image-policy.ts`) | `sharp` (`^0.35.5`) is installed. `readImage()` enforces `MAX_IMAGE_BYTES = 4 MB` streaming cap; `prepareImage()` validates magic bytes (`jpeg/png/webp`), rejects animated/25MP+ inputs, auto-rotates EXIF, resizes to `2400px`, and strips metadata. | **Directly reusable** for customer UGC validation and EXIF GPS stripping! Note: mobile cameras often shoot 5–12 MB files, and Vercel Serverless caps request bodies at `4.5 MB`, so client-side `<canvas>` pre-downscaling before upload is essential. |
| **Cloud Storage** (`app/api/admin/media/route.ts`, `next.config.ts`) | `@vercel/blob` (`^2.8.2`) configured via `BLOB_READ_WRITE_TOKEN`; `next.config.ts` already whitelists `*.public.blob.vercel-storage.com`. | Reuse `@vercel/blob` under a dedicated token-authenticated `POST /api/feedback/media` route (never expose `/api/admin/media` publicly). |
| **Brand Logo & Theme** (`app/icon.svg`, `app/globals.css`) | SVG mountain icon (`#0d3d2e`, `#faf8ef`, `#20b889`), `--green: #1D9E75`, `--bg: #FAFAF8`, `--bg-cream: #F3EEE3`, `Playfair Display` + `DM Sans`. | Available directly for client `<canvas>` and server template branding. |
| **Rate Limiting & Privacy** (`lib/login-throttle.ts`, `app/privacy/page.tsx`) | In-memory throttling in `login-throttle.ts` (best-effort per instance); `app/privacy/page.tsx` covers only enquiry contact fields. | Add DB-backed per-invite upload limits (e.g., max 4 photos/invite) and update `/privacy` for UGC photo consent & deletion rights. |
