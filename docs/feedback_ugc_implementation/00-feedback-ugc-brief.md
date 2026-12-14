# Post-Completion Feedback & Branded UGC Marketing — Project Brief

> **Document**: `00-feedback-ugc-brief.md`
> **Branch**: `feature/feedback` (branched from `main` at `e059fd4`)
> **Owner Alignment**: **APPROVED IN PRINCIPLE — Owner agrees with the proposed Feedback + Branded UGC Template & Social Sharing concept**
> **Implementation Status**: Pre-implementation (Documentation & Open Questions only; awaiting Open Question sign-off before coding)
> **Last updated**: 2026-12-14

---

## 1. Executive Summary & Agreed Direction

StayLocal v2 currently handles **Tours** (`/tours`, `/trip/[slug]`), **Treks** (`/treks`, `/treks/[slug]`), and standalone **Adventures** (`/adventures`, `/adventures/[slug]`) through an enquiry-first booking workflow backed by the unified `Booking` table.

Following technical review and UI mockup inspection, the owner has **agreed to proceed** with combining two capabilities into one cohesive post-trip experience on **`feature/feedback`**:

1. **Automated Post-Completion Feedback Flow**:
   - When an admin marks any completed Tour, Trek, or Adventure booking as **`completed`**, the customer automatically receives an email with a secure, unique, single-use feedback link (`/feedback?token=...`).
   - Customers submit star ratings, aspect ratings, written reviews, and optional publication consent without needing any customer login account.
2. **Branded User-Generated Content (UGC) Photo Studio & Social Sharing**:
   - Alongside the feedback form, customers can pick multiple travel photos from their device gallery or capture photos directly on mobile (`capture="environment"`).
   - Using StayLocal's exact visual identity (`#FAFAF8` ivory, `#F5F2EA` cream, `#1D9E75` emerald, `#0d6b50` deep forest, StayLocal mountain logo, and tagline), the system generates downloadable, high-resolution (`1080×1350`) branded keepsake cards.
   - Customers can immediately download and share these branded cards across **WhatsApp, Instagram, X (Twitter), Facebook, and LinkedIn**, with StayLocal's handle, website link, and Open Graph preview cards (`og:image`) maximized wherever each platform allows.

---

## 2. Architectural & Coding Guidelines (`docs/codebase-handbook/`)

All future implementation on `feature/feedback` will strictly follow StayLocal v2 engineering standards:

- **Reuse Existing Infrastructure First**: Leverage installed `sharp` (`0.35.5`), `@vercel/blob` (`^2.8.2`), `lib/image-upload.ts` (`readImage`, `prepareImage`), `lib/image-policy.ts`, and `app/icon.svg` rather than adding bloated image/browser binaries.
- **Additive Sidecar Schema**: Add `Booking.completedAt`, `FeedbackInvite`, `Feedback`, and `FeedbackMedia` plus an additive SQL upgrade script in `prisma/upgrades/`, keeping existing `Trip`, `TrekContent`, and `ActivityContent` tables untouched.
- **Server Components Default & Thin Route Handlers**: Keep `page.tsx` files as React Server Components (`force-dynamic` where tokenized), push interactive canvas/rating UI to `'use client'` leaf components, and isolate business/DB logic under `lib/feedback/`, `lib/email/`, and `lib/booking-status.ts`.
- **Security & Strict Typing**: Zero `any`, `z.strictObject()` validation, `adminAccess('admin', req)` CSRF checks on admin mutations, `Serializable` transactions, SHA-256 hashed tokens, and automatic EXIF/GPS metadata stripping.

---

## 3. Document Index (`docs/feedback_ugc_implementation/`)

| File | Contents |
|---|---|
| `00-feedback-ugc-brief.md` | Agreed scope, owner alignment, handbook rules, and index |
| `01-existing-system-analysis.md` | Audited state of `main` (`e059fd4`) and reusable modules |
| `02-ux-blueprint-and-ui-mockup.md` | End-to-end UX flow, generated StayLocal UI mockup, and screen breakdowns |
| `03-technical-database-and-security-spec.md` | Prisma models, additive SQL plan, hybrid Canvas + Sharp pipeline, APIs, security & Blob cost analysis |
| `04-social-sharing-feasibility-and-risks.md` | Platform-by-platform API feasibility (WhatsApp, Instagram, X, Facebook, LinkedIn), limitations, and mitigations |
| `05-implementation-plan-and-complexity.md` | Phased build plan, effort estimates (~22–33 hrs), and QA/Vitest strategy |
| `06-open-questions.md` | Open decisions for the owner before coding begins |
