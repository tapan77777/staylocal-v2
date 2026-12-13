# Implementation Plan, Testing & Rollout Strategy

> **Document**: `05-implementation-plan-and-testing.md`
> **Phase**: Pre-implementation (Execution Roadmap)
> **Last updated**: 2026-12-08

---

## 1. Phased Implementation Roadmap

*(Begins ONLY after Owner resolves `06-open-decisions.md` — especially D0 base branch — and approves coding.)*

### Phase 1 — Branch Setup & Database Foundation
1. Create the new feature branch from the owner-chosen base (`feature/trek` or `main` per Decision D0).
2. Update `prisma/schema.prisma` with additive sidecar models (`ProductKind.ACTIVITY`, `ActivityContent`, `ActivitySession`, `ActivityEnquiry`, `Booking.completedAt`, `FeedbackInvite`, `Feedback`).
3. Write additive SQL upgrade script `prisma/upgrades/20261208_adventure_feedback.sql` with defensive `CHECK` constraints and indexes.
4. Run `npx prisma generate` and verify SQL upgrade on an isolated local/preview PostgreSQL database first (preserving `lib/preview-isolation.ts` checks).

### Phase 2 — Backend Services, Validation & Email Layer
1. Implement `lib/booking-status.ts` (`completed` state + valid transitions).
2. Implement `lib/email/mailer.ts` and `lib/email/templates/feedback-invite.ts` with header-injection & HTML escaping protections.
3. Implement `lib/feedback/` (`flags.ts`, `tokens.ts`, `schema.ts`, `store.ts`).
4. Implement `lib/activities/` (`flags.ts`, `schema.ts`, `store.ts`, `enquiry.ts`, `seo.ts`).
5. Extend `lib/public-catalogue.ts`, `lib/treks/store.ts` (`publicInventoryOnly`), `lib/discovery.ts`, and `app/api/bookings/route.ts` so `ACTIVITY` inventory is safely filtered, priced, and bookable without affecting existing Treks or Tours.
6. Implement new Route Handlers:
   - `app/api/admin/activities/route.ts` & `[id]/route.ts`
   - `app/api/admin/bookings/[id]/route.ts` (updated for `completed` + invite dispatch)
   - `app/api/admin/bookings/[id]/feedback-invite/route.ts`
   - `app/api/feedback/route.ts`
   - `app/api/admin/feedback/route.ts` & `[id]/route.ts`

### Phase 3 — Admin UI (Activity Studio, Booking Completion & Feedback Dashboard)
1. Add `Create Adventure` card in `components/admin/CreatePackageChoice.tsx` and wire `app/admin/trips/new/page.tsx` + `[id]/edit/page.tsx` + `app/admin/trips/page.tsx`.
2. Build `components/admin/ActivityBuilder.tsx` + `ActivityBuilder.module.css`.
3. Update `app/admin/bookings/page.tsx` and `components/admin/BookingActions.tsx` with `completed` filter pill, `Mark Completed` action, optional email prompt, delivery status badges, and copy-link fallback.
4. Build `app/admin/feedback/page.tsx` and `components/admin/FeedbackModerationRow.tsx`, and register in `app/admin/layout.tsx`.

### Phase 4 — Public Frontend (Adventure Pages, Feedback Page & Navigation)
1. Build `/adventures` (`app/adventures/page.tsx`) and `/adventures/[slug]` (`app/adventures/[slug]/page.tsx`) with `components/activities/*`.
2. Build `/feedback` (`app/feedback/page.tsx`) and `components/feedback/FeedbackForm.tsx`.
3. Update `components/Navbar.tsx`, `components/DiscoveryLinks.tsx`, `components/Footer.tsx`, and `app/sitemap.ts`.

### Phase 5 — Automated Tests, Manual QA & Deployment Readiness
1. Write Vitest tests covering all domain logic, API security, and component states.
2. Run `npx tsc --noEmit`, `npm run lint`, `npm run test`, and `npm run build`.
3. Apply SQL upgrade to target Neon database(s), configure environment variables, and execute E2E verification.

---

## 2. Automated Test Plan (`__tests__/`)

Following `docs/codebase-handbook/15-testing-guide.md`, every new service and API path requires unit/integration coverage in `__tests__/`:

| Test File | Scope & Key Assertions |
|---|---|
| `__tests__/booking-status.test.ts` | `pending → confirmed → completed` allowed; `completed → pending/cancelled` blocked; idempotent re-submission passes |
| `__tests__/activity-schema.test.ts` | `activityWriteSchema` rejects unknown keys (`strictObject`), rejects unsafe `image` URLs, validates min/max age & weight bounds (`max >= min`), checks `activityPublicationProblems()` |
| `__tests__/activity-api.test.ts` | Admin CSRF & auth (`401`/`403`), `POST /api/bookings` routes `ACTIVITY` to `saveActivityEnquiry()` independently without any trek/tour, rejects paused sessions and excessive group sizes, snapshots `priceAdult` |
| `__tests__/feedback-tokens.test.ts` | Raw tokens never match stored `tokenHash`, SHA-256 deterministic lookup works, expired/revoked/used tokens return accurate states |
| `__tests__/feedback-api.test.ts` | `PATCH /api/admin/bookings/[id]` marks completed & triggers email stub; missing email records `SKIPPED_NO_EMAIL`; `POST /api/feedback` enforces `1–5` ratings, single-use `409 Conflict` on replay, blocks `isPublic=true` without `consentToPublish` |
| `__tests__/activity-ui.test.tsx` | `ActivityDetail` renders safety rules, independent booking form, and WhatsApp mode when `enquiryOnly` |
| `__tests__/feedback-ui.test.tsx` | `FeedbackForm` submits valid payload, renders thank-you state, handles invalid/used token states gracefully |
| **Regression Suite** | All 27+ existing test files in `__tests__/` must continue passing (`npm run test`). |

---

## 3. Manual QA Checklist

### Adventure (Activity) Flows
- [ ] Visitor navigates directly to `/adventures` from Navbar / Homepage `DiscoveryLinks` / Footer.
- [ ] Category, location, thrill level, and price filters work accurately.
- [ ] Opening `/adventures/rishikesh-bungee` displays duration, age/weight limits, medical cautions, experience steps, pricing options, and sticky booking form.
- [ ] Submitting the booking form creates a `Booking` + `ActivityEnquiry` row **with no trek or tour selected**.
- [ ] `enquiryOnly` activity hides price/form and shows pre-filled WhatsApp CTA.
- [ ] Legacy `/treks`, `/tours`, and `/trips` continue working identically.

### Post-Completion Feedback Flows
- [ ] Admin confirms a booking (Trek, Tour, and Activity tested separately).
- [ ] Admin clicks **Mark Completed** on `/admin/bookings`:
  - [ ] With customer email present → `completed` saved, `FeedbackInvite` created (`SENT`), email arrives in inbox with working `/feedback?token=...` link.
  - [ ] Without customer email → `completed` saved, `SKIPPED_NO_EMAIL` shown, admin can either supply email & resend OR copy one-time link.
- [ ] Opening emailed link loads `/feedback?token=...` showing the exact completed Trek/Tour/Activity title and customer first name.
- [ ] Submitting feedback saves row in `Feedback`, updates `/admin/feedback` KPIs, and blocks re-submission if the same link is opened again.
- [ ] Tampered or expired token displays calm error state without leaking any customer data.

---

## 4. Environment Variables Checklist

| Variable | Purpose | Required When |
|---|---|---|
| `ADVENTURE_SYSTEM_ENABLED` | `'1'` enables public & admin adventure routes | Ready to enable Adventures |
| `ADVENTURE_WRITES_ENABLED` | `'1'` (or unset when system enabled) allows admin saves | Ready to author Adventures |
| `FEEDBACK_SYSTEM_ENABLED` | `'1'` enables `/feedback` and invite generation | Ready to enable Feedback |
| `RESEND_API_KEY` | Transactional email API key (if Option A selected in D4) | Automated email dispatch |
| `EMAIL_FROM` | Verified sender address, e.g. `StayLocal <feedback@staylocal.in>` | Automated email dispatch |
| `PREVIEW_DATABASE_ID` / `PRODUCTION_DATABASE_ID` | Existing Vercel Preview isolation check (`lib/preview-isolation.ts`) | Any Vercel Preview deployment |
