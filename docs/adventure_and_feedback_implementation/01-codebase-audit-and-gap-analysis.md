# Codebase Audit & Gap Analysis

> **Document**: `01-codebase-audit-and-gap-analysis.md`
> **Phase**: Pre-implementation (Read-Only Research)
> **Last updated**: 2026-12-08

---

## 1. Direct Answers to Key Audit Questions

### Q1. Is the backend implemented for the Adventure (Activity) feature?
**No.** There is no database model, API route, validation schema, or service layer for standalone bookable activities/adventures. Everything for this feature (database schema additions, `lib/activities/*` service layer, API extensions, admin studio, and public pages) must be designed and built.

### Q2. Is the feedback form page or backend created?
**No.** Neither the public feedback form page (`/feedback`), nor any feedback API (`/api/feedback`), nor any database model (`Feedback`, `FeedbackInvite`), nor any post-completion email trigger/provider exists anywhere in the repository.

### Q3. Do we have to build frontend, backend, and database schema?
**Yes — all three layers are required** for both features:
1. **Database schema** (`prisma/schema.prisma` + additive SQL script in `prisma/upgrades/`)
2. **Backend** (service modules in `lib/`, Zod validation, route handlers in `app/api/`, email dispatcher)
3. **Frontend** (public listing/detail pages, feedback page, homepage/nav discovery links, admin studio & booking/feedback management UI)

---

## 2. Verified Current Codebase Inventory

### 2.1 Database Models (`prisma/schema.prisma`)

| Model / Enum | Current Purpose | Relevance to New Features |
|---|---|---|
| `Trip` | Core product catalog row (slug, title, location, category, duration, price, status, JSON arrays) | Can act as canonical parent for Activities via Sidecar Pattern (`TripClassification.kind`), keeping unified catalogue & slug uniqueness. |
| `TripPackage` | Duration/option pricing rows linked to `Trip` | Reusable for Activity variants/packages (e.g. "Solo Jump", "Jump + Video Package"). |
| `TripClassification` (`ProductKind`: `TREK \| TOUR`) | Sidecar table distinguishing dedicated treks from tours | Currently **only** supports `TREK` and `TOUR`. Needs extension (e.g., `ACTIVITY` or `ADVENTURE`). |
| `TrekContent` / `TrekDeparture` / `TrekEnquiry` | Sidecar tables for multi-day treks and batch departures | Shows the exact architectural pattern to follow for `ActivityContent` / `ActivitySession` / `ActivityEnquiry`. |
| `Experience` | Stores founder's personal travel stories (`visited Boolean`, rendered on homepage `FounderSection`) | **Not bookable activities.** Only displays non-bookable "Been there ✓" cards linked to existing `Trip` slugs (`app/page.tsx:L46-49`). Do not repurpose this for bookable adventures. |
| `Booking` | Customer enquiry/booking records (`status: "pending" \| "confirmed" \| "cancelled"`, `email`, `tripSlug`, `packageId`) | Already stores `email` (optional `""` default) and `tripSlug`. Missing `'completed'` status, completion timestamp, and feedback relation. |
| `User` | Admin/Editor accounts (`role`: `'admin'` \| `'editor'`) | Existing RBAC (`content` vs `admin`) applies cleanly to activity authoring vs booking/feedback moderation. |

### 2.2 Backend & Service Layer (`lib/` and `app/api/`)

| Area | What Exists Now | Gap for Adventure & Feedback |
|---|---|---|
| **Product Classification & Schemas** | `lib/trip-schemas.ts` (`productKind: z.enum(['TREK', 'TOUR'])`), `lib/discovery.ts` (`DiscoveryKind = 'treks' \| 'tours'`) | No `ACTIVITY`/`ADVENTURE` kind, no activity Zod schema, no activity eligibility/slot schemas. |
| **Public Catalogue & API** | `lib/public-catalogue.ts`, `app/api/trips/route.ts`, `app/api/trips/[slug]/route.ts` | Routes everything non-`TREK` to `/trip/${slug}`. Must recognize activities and route to `/adventures/${slug}` (or `/activities/${slug}`), and avoid showing multi-day `days/nights` assumptions on 30-minute activities. |
| **Booking Submission** | `app/api/bookings/route.ts`, `lib/validation.ts`, `lib/treks/enquiry.ts` | `validateBooking` requires `tripSlug`, allows empty `email`, sets `people` 1–50, `month` text. Does not handle activity session/time-slot validation or activity participant pricing snapshot. |
| **Booking Lifecycle** | `lib/booking-status.ts`, `app/api/admin/bookings/[id]/route.ts` | `bookingStatuses` is strictly `['pending', 'confirmed', 'cancelled']`. `PATCH` rejects any payload key other than `status` and blocks any status outside those three. |
| **Email Infrastructure** | *None* (`package.json` has no `resend`, `nodemailer`, `@sendgrid/mail`, etc.; `lib/config.ts` only has `brand.email = 'hello@staylocal.in'` for display) | Must add an email transport abstraction (`lib/email/`), provider SDK or HTTP API client, env config, and HTML/text template rendering. |
| **Feedback API** | *None* | Must build `GET /api/feedback` (token lookup/verification), `POST /api/feedback` (public submission), `POST /api/admin/bookings/[id]/feedback-invite` (manual resend/generate), and `GET/PATCH /api/admin/feedback`. |

### 2.3 Frontend & Admin (`app/` and `components/`)

| Area | What Exists Now | Gap for Adventure & Feedback |
|---|---|---|
| **Public Routes** | `/`, `/treks`, `/treks/[slug]`, `/tours`, `/trips`, `/trip/[slug]`, `/about`, `/contact`, `/privacy`, `/terms`, `/cancellation` | Missing `/adventures` (listing), `/adventures/[slug]` (detail), and `/feedback` (customer feedback form). |
| **Navigation & Homepage** | `components/Navbar.tsx` (`Home`, `Treks`, `Tours`, `About`, `Contact`), `components/DiscoveryLinks.tsx` (`Treks`, `Tours`, `All trips`), `components/Footer.tsx`, `app/sitemap.ts` | Need Adventure entry points across Navbar, DiscoveryLinks, Footer, and dynamic sitemap. |
| **Category Filters** | `components/CategoryCircles.tsx` (`All`, `Mountains`, `Islands`, `Wildlife`, `Trekking`, `Beaches`, `Culture`) | Currently filters `Discover` on the homepage by `Trip.category`; does not yet link or highlight standalone Adventure Activities. |
| **Admin Creation Choice** | `app/admin/trips/new/page.tsx` + `components/admin/CreatePackageChoice.tsx` | Only offers two cards: **Create Trek** and **Create Tour**. Needs a third card: **Create Adventure / Activity** (`?kind=activity`). |
| **Admin Bookings UI** | `app/admin/bookings/page.tsx` + `components/admin/BookingActions.tsx` | Only renders `Confirm` and `Cancel` buttons. Needs `Mark Completed` action, customer email display/edit check, and feedback invite status badge + resend/copy-link control. |
| **Admin Feedback View** | *None* | Needs `/admin/feedback` route + nav item in `app/admin/layout.tsx`. |

---

## 3. Git Branch Comparison (`main` vs `feature/trek`)

The repository currently has two primary development branches relevant to the user's open decision on where to branch from:

| Aspect | `main` (`3da56b3`) | `feature/trek` (`8135727`, current `HEAD`) |
|---|---|---|
| **Commits ahead of `main`** | 0 (baseline) | +2 commits: `1d0f601 added trek`, `8135727 fixed ui in trek page and home page` |
| **Trek Backend & Schema** | Already present (`TrekContent`, `TrekDeparture`, `TrekEnquiry`, `TripClassification`, `lib/treks/*`) | Same schema & backend + minor fix in `lib/treks/store.ts` and `lib/admin-errors.ts` |
| **Trek Frontend UI** | Earlier/simpler Trek components | Full upgraded Trek UI (`Crystals`, `TrekGallery`, `TrekMotion`, upgraded `TrekDetail`, `TrailOverview`, `ElevationProfile`, `TrekListing`, 1,600+ lines in `Treks.module.css`) |
| **Shared Homepage / Nav / Admin Files** | Baseline `Navbar.tsx`, `DiscoveryLinks.tsx`, `CategoryCircles.tsx`, `TrekBuilder.tsx` | Modified `Navbar.tsx`, `DiscoveryLinks.tsx` (editorial row), `CategoryCircles.tsx` (centered), `TrekBuilder.tsx` |
| **Tests** | Existing suite | +17 lines across `__tests__/trek-store-compatibility.test.ts` and `__tests__/trek-ui.test.tsx` |

### Architectural Implications for Branch Choice
- **Branching from `feature/trek`**: Avoids merge conflicts on shared UI files (`Navbar.tsx`, `DiscoveryLinks.tsx`, `CategoryCircles.tsx`, `Treks.module.css`) and builds on the latest `lib/admin-errors.ts` and `lib/treks/store.ts` fixes. However, the new branch will inherit `feature/trek`'s commits when merged unless `feature/trek` is merged to `main` first.
- **Branching from `main`**: Keeps the new features decoupled from any unmerged `feature/trek` changes, allowing independent release to `main`, but will require carefully merging shared touchpoints (`Navbar.tsx`, `DiscoveryLinks.tsx`, `prisma/schema.prisma`, `CreatePackageChoice.tsx`) once both branches converge.

*(Kept open for Owner Decision **D0** in `06-open-decisions.md`.)*

---

## 4. Risk Register (Specific to These Two Features)

| Risk | Likelihood | Impact | Mitigation in Design |
|---|---|---|---|
| **Missing Customer Email on `Booking`** | High | High | Currently `Booking.email` is optional (`""` default). If an admin marks a phone-only booking `completed`, no email can be sent automatically. Mitigation: support admin email entry at completion time + always generate a copyable `/feedback?token=...` link in `/admin/bookings` (and optionally require email on new bookings — Decision D6). |
| **Token Guessing / Unauthorized Feedback Submission** | Medium | High | Use 256-bit `crypto.randomBytes(32)`, store only SHA-256 hash in DB, enforce single-use `usedAt` inside a `Serializable` transaction, and enforce expiry (e.g. 30 days). |
| **Duplicate Emails Sent on Repeated Status Clicks** | Medium | Medium | Guard `FeedbackInvite` creation with an idempotent check/unique constraint per booking and separate explicit "Resend Invite" with cooldown. |
| **Email Provider Failure Blocking Booking Status Update** | Medium | Medium | Commit the `'completed'` status transition in PostgreSQL first, then send email and record `FeedbackInvite.deliveryStatus` (`SENT` / `FAILED` / `SKIPPED_NO_EMAIL`) so admin sees delivery state and can retry without losing booking state. |
| **Mixing Multi-Day Trip Assumptions into Activities** | High | Medium | Activities take 30 mins–4 hours, not `days/nights`. `ActivityContent` stores `durationMinutes` / `durationLabel` and `ActivitySession` slots instead of multi-day itineraries; `TripPackage` adapter sets `days: 1, nights: 0` cleanly. |
| **Preview Deployment DB Isolation Failure** | Low | High | Preserve `lib/prisma.ts` + `assertPreviewIsolation()`. Ensure additive SQL upgrade scripts run cleanly on Preview DB before deploying new Prisma models. |
