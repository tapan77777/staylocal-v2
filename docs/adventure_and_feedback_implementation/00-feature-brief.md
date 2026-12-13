# Adventure (Activity) & Post-Completion Feedback — Feature Brief

> **Document**: `00-feature-brief.md`
> **Phase**: Pre-implementation (Research & Planning Only)
> **Status**: AWAITING OWNER APPROVAL & BRANCH DECISION BEFORE CODING
> **Created**: 2026-12-08

---

## 1. Executive Summary

StayLocal v2 currently supports **Tours** (`/tours`, `/trip/[slug]`) and **Treks** (`/treks`, `/treks/[slug]`), alongside a homepage founder showcase (`Experience` model). This initiative introduces two interconnected capabilities on a **new feature branch**:

1. **Dedicated Adventure (Activity) Section**: A standalone public listing and detail experience for single-session adventure activities (e.g., bungee jumping, paragliding, ziplining, sky cycling, river rafting). Activities are **completely independent** — customers can discover and book/enquire about an activity without booking any trek or tour.
2. **Automated Post-Completion Feedback Flow & Dedicated Feedback Page**: Replaces the current manual process where admins manually send feedback forms after a trek or tour ends. When a customer's Trek, Tour, or Activity booking is marked **completed**, the system automatically emails a secure, single-use feedback link to the customer that routes directly to a dedicated StayLocal feedback form page (`/feedback`), storing structured feedback linked to the booking and product.

---

## 2. Audit Verdict (Current State Summary)

A full inspection of the repository confirms that **neither feature is implemented yet**:

- **Adventure (Activity) Booking System**: **0% implemented** in database schema, backend APIs, admin studio, and public routes. (The existing `Experience` model in `prisma/schema.prisma` powers only the non-bookable "Places I've actually been" founder cards in `components/FounderSection.tsx`.)
- **Feedback Form Page & Email Automation**: **0% implemented**. There is no `/feedback` page, no `/api/feedback` route, no `Feedback` or `FeedbackInvite` table, no `'completed'` status in `lib/booking-status.ts`, and no email-sending dependency or service in `package.json` or `lib/`.

**Conclusion**: Both features require full-stack implementation across **Database Schema (additive SQL + Prisma)**, **Backend Service Layer & Route Handlers (`lib/` + `app/api/`)**, **Email Infrastructure**, **Admin Panel (`app/admin/`)**, and **Public Frontend (`app/` + `components/`)**.

---

## 3. Architectural & Coding Guidelines (From `docs/codebase-handbook/`)

All planned design and future implementation must strictly comply with the StayLocal v2 Codebase Handbook (`docs/codebase-handbook/`):

| Rule / Principle | Requirement | Handbook Reference |
|---|---|---|
| **Sidecar Pattern (OCP)** | Extend `Trip` + `TripPackage` + `Booking` via sidecar tables (`TripClassification`, `ActivityContent`, `ActivitySession`, `ActivityEnquiry`) rather than mutating core `Trip` with dozens of activity-specific nullable columns. | `05-system-design-and-principles.md` |
| **Service Layer Separation** | Keep HTTP Route Handlers thin; place business logic, validation, and Prisma transactions inside `lib/activities/`, `lib/feedback/`, and `lib/email/`. | `12-backend-development-guide.md` |
| **Server Components by Default** | All public and admin `page.tsx` files must be React Server Components; push `'use client'` strictly to interactive leaf components. | `11-frontend-development-guide.md` |
| **Strict TypeScript & Zod** | Zero `any`. Use `z.strictObject()` with explicit `.max()` bounds, `z.infer<>` types, and discriminated union results `{ ok: true; data } \| { ok: false; error }`. | `13-coding-standards.md` |
| **Security & CSRF** | Guard every admin route with `await adminAccess(permission, req)` (passing `req` on mutations), guard admin pages with `await requireAdmin()`, sanitize IDs with `positiveId()`, validate image URLs with `safeImageUrl`, and never expose `operatorNetRate` / private fields publicly. | `13-coding-standards.md`, `17-security-analysis.md` |
| **Transactional Integrity & Concurrency** | Use `prisma.$transaction(..., { isolationLevel: 'Serializable' })` for multi-table writes, verify `expectedUpdatedAt` on edits, and never hard-delete items linked to booking/enquiry history. | `13-coding-standards.md` |
| **Design System Continuity** | Use existing StayLocal CSS tokens (`--green: #1D9E75`, `--bg: #FAFAF8`, `--bg-cream: #F3EEE3`, `--font-playfair`, `--font-dm-sans`), Tailwind CSS v4, and CSS Modules for rich studios/pages. | `app/globals.css`, `11-frontend-development-guide.md` |
| **Next.js 16 Async Params** | Always `await params` and `await searchParams` in dynamic pages and Route Handlers. | `13-coding-standards.md` |
| **Preview DB Isolation** | Preserve `lib/prisma.ts` / `lib/preview-isolation.ts` invariants; add additive SQL scripts under `prisma/upgrades/` rather than destructive migrations. | `09-database-architecture.md` |

---

## 4. Scope of Work

### Feature 1 — Dedicated Adventure (Activity) Section
- **Public Listing Page** (`/adventures` or `/activities` — see Decision D1): Filterable catalogue of standalone adventure activities (category/type such as Bungee Jumping, Paragliding, Ziplining, Sky Cycling; location/hub; difficulty/thrill level; price).
- **Public Detail Page** (`/adventures/[slug]`): Activity-specific layout highlighting location/launch site, duration/session length, safety requirements (min/max age, weight limits, health restrictions), inclusions, operator verification, time-slot/batch selection, add-ons (optional), FAQs, and independent booking/enquiry form.
- **Independent Booking Flow**: Submits directly to `POST /api/bookings` without requiring any trek or tour selection.
- **Navigation & SEO Discovery**: Entry points in `Navbar`, homepage `DiscoveryLinks`, `Footer`, `app/sitemap.ts`, and Schema.org JSON-LD.
- **Admin Activity Studio**: Create/edit/publish activities, manage sessions/slots and safety specifications, and manage enquiries in `/admin/bookings`.

### Feature 2 — Post-Completion Feedback System & Automated Email
- **Booking Lifecycle Extension**: Add `'completed'` state to `lib/booking-status.ts` and `/admin/bookings` (`BookingActions`), allowing admins to mark confirmed Treks, Tours, and Activities as completed.
- **Automated Email Dispatch**: Upon marking a booking `'completed'` (and/or via scheduled end-date check — see Decision D5), generate a cryptographically secure single-use feedback token, store its SHA-256 hash in `FeedbackInvite`, and email the customer a personalized feedback link.
- **Dedicated Public Feedback Page** (`/feedback?token=...`): Clean, mobile-friendly form tailored to the completed Trek, Tour, or Activity (star rating, aspect ratings, written review, optional recommendation/consent toggle), with graceful handling of expired, invalid, or already-submitted tokens.
- **Admin Feedback Management** (`/admin/feedback`): Track invite delivery status, resend/copy invite link fallback (especially when a customer enquired without email), read submitted feedback, and approve/moderate testimonials if public display is enabled.

### Out of Scope (Unless Explicitly Approved in Open Decisions)
- Online payment gateway / instant card/UPI checkout (StayLocal currently operates enquiry-first; see Decision D3).
- Customer login accounts / member portals (customers access feedback via secure signed/tokenized link from email).
- Multi-vendor self-service operator portals (admin-managed inventory only).

---

## 5. Success Criteria

| Area | Criterion | Verification Method |
|---|---|---|
| **Adventure Independence** | Visitor can browse `/adventures`, open `/adventures/rishikesh-bungee`, and submit a booking enquiry without selecting any trek or tour. | Playwright / manual E2E + `POST /api/bookings` test |
| **Sidecar Compliance** | Existing `Trip`, `TrekContent`, and `UniversalTrip` routes and tests continue passing with zero regressions. | `npm run test` (Vitest suite) |
| **Completion → Email** | Admin marks a confirmed booking `completed` → `FeedbackInvite` created (hashed token) → email sent via configured provider (or error surfaced cleanly without corrupting state). | Integration test + mail sandbox check |
| **Feedback Submission** | Customer opens emailed link → submits ratings/comments → `Feedback` saved, invite marked used, replay blocked (`409 Conflict`). | API + UI test |
| **Security & Standards** | `npm run lint`, `npx tsc --noEmit`, CSRF checks, Zod strict validation, and zero PII/token leaks in logs. | CI / CLI checks |

---

## 6. Document Index

| File | Purpose |
|---|---|
| `00-feature-brief.md` | Project goals, scope, handbook constraints, and success criteria |
| `01-codebase-audit-and-gap-analysis.md` | Verified inventory of current codebase, branch diff (`main` vs `feature/trek`), and exact gaps |
| `02-ux-design-blueprint.md` | Wireframes, user flows, section structures, and email/form UX |
| `03-technical-and-database-spec.md` | Prisma schema, SQL upgrade plan, API endpoints, service layer, email architecture, security |
| `04-component-and-file-spec.md` | File-by-file module contracts, RSC/client boundaries, SEO & styling specs |
| `05-implementation-plan-and-testing.md` | Phased build sequence, Vitest test matrix, and rollout checklist |
| `06-open-decisions.md` | Owner decisions required before implementation, starting with **D0: Base Branch (`feature/trek` vs `main`)** |
