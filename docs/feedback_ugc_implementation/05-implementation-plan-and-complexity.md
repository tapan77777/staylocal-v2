# Implementation Plan, Effort & Testing Strategy

> **Document**: `05-implementation-plan-and-complexity.md`
> **Branch**: `feature/feedback`
> **Last updated**: 2026-12-14

---

## 1. Phased Implementation Plan

*(Coding starts only after Owner answers `06-open-questions.md` and approves implementation.)*

### Phase 1 — Database Schema & Booking Completion (`4–6 hrs`)
1. Add `Booking.completedAt`, `FeedbackInvite`, `Feedback`, and `FeedbackMedia` to `prisma/schema.prisma` + additive SQL script `prisma/upgrades/202612XX_feedback_ugc_system.sql`.
2. Extend `lib/booking-status.ts` (`pending → confirmed → completed`).
3. Update `PATCH /api/admin/bookings/[id]` (`app/api/admin/bookings/[id]/route.ts`) to transition to `'completed'`, accept optional `customerEmail`, issue `FeedbackInvite`, and trigger email outside the DB transaction.
4. Update `app/admin/bookings/page.tsx` and `components/admin/BookingActions.tsx` (`Completed` filter, `Mark Completed` button, email prompt modal, delivery badge, and copy-link fallback).

### Phase 2 — Email Infrastructure & Core Feedback Submission (`6–9 hrs`)
1. Implement `lib/email/mailer.ts` (Resend REST/SDK adapter) and `lib/email/templates/feedback-invite.ts` (HTML + plain-text escaped template).
2. Implement `lib/feedback/flags.ts`, `tokens.ts`, `schema.ts`, and `store.ts`.
3. Build `GET`/`POST /api/feedback`, `POST /api/admin/bookings/[id]/feedback-invite`, `GET`/`PATCH /api/admin/feedback`.
4. Build `app/feedback/page.tsx` (`force-dynamic`, `noindex`), `components/feedback/FeedbackForm.tsx`, and `app/admin/feedback/page.tsx` (+ sidebar link in `app/admin/layout.tsx`).

### Phase 3 — Branded UGC Photo Studio & Social Share Hub (`8–12 hrs`)
1. Build client `<canvas>` template renderer & multi-photo gallery/camera picker (`components/feedback/UgcTemplateStudio.tsx`) supporting 3 templates (*Emerald Stamp*, *Polaroid Story*, *Summit Frame*) + client >4 MB downscaling.
2. Build `POST /api/feedback/media` reusing `lib/image-upload.ts` (`readImage`, `sharp` validation, EXIF/GPS stripping, JPEG encoding, `@vercel/blob` upload) bound to active invite tokens (`max 4` photos).
3. Build Post-Submit Share Hub (Download JPEG, mobile `navigator.share({ files })`, Copy Caption & `@handle`, WhatsApp/Instagram/X/Facebook/LinkedIn actions) and public Open Graph card route `app/share/[shareId]/page.tsx`.
4. Add photo moderation & Blob cleanup (`del()`) to `app/admin/feedback/page.tsx`.

### Phase 4 — Legal Disclosure, Testing & Rollout (`4–6 hrs`)
1. Update `app/privacy/page.tsx` (UGC photo consent, license, deletion policy).
2. Write Vitest suites (`booking-status.test.ts`, `feedback-tokens.test.ts`, `feedback-api.test.ts`, `feedback-media.test.ts`, `feedback-ui.test.tsx`).
3. Run `npx prisma validate`, `npx tsc --noEmit`, `npm run lint`, and Vitest, then apply additive SQL upgrade after owner confirmation.

**Total Estimated Effort**: **22–33 hours**.

---

## 2. Automated & Manual Verification Matrix

| Test File / Check | Key Assertions |
|---|---|
| `__tests__/booking-status.test.ts` | `confirmed -> completed` succeeds; `completed -> cancelled/pending` blocked; idempotent retry succeeds. |
| `__tests__/feedback-tokens.test.ts` | Raw tokens never persisted; SHA-256 deterministic match; expired/revoked/used tokens rejected cleanly. |
| `__tests__/feedback-api.test.ts` | `PATCH /api/admin/bookings/[id]` issues invite & handles missing email (`SKIPPED_NO_EMAIL`); `POST /api/feedback` enforces `1–5` ratings, single-use `409` on replay, links `FeedbackMedia`, and blocks `APPROVED` without `consentToPublish`. |
| `__tests__/feedback-media.test.ts` | Rejects unauthenticated/expired tokens, >4 MB files, animated/invalid MIME bytes, >4 uploads per invite, and strips EXIF metadata. |
| `__tests__/feedback-ui.test.tsx` | Form states (`valid`, `used`, `expired`, `invalid`), template selection, consent defaults (`false`), and Share Hub rendering. |
| **Device QA** | Verify mobile camera capture (`capture="environment"`), iOS/Android `navigator.share({ files })`, WhatsApp & X Open Graph `og:image` previews, and Instagram Download + Copy Caption flow. |
