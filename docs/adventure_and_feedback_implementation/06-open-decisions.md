# Open Decisions Required Before Implementation

> **Document**: `06-open-decisions.md`
> **Phase**: Pre-implementation
> **Status**: 🔴 OWNER DECISIONS REQUIRED BEFORE ANY CODE IS WRITTEN
> **Last updated**: 2026-12-08

---

> [!IMPORTANT]
> No application code, Prisma migration, or branch edits have been made yet.
> Please review **D0** (the branch strategy decision) and **D1–D8** below. Reply with your choices and say **"approved, start coding"** when ready to begin implementation.

---

## D0 — Git Branch Strategy: Fetch Existing Code from `feature/trek` or `main`? (CRITICAL)

**Question**: From which branch should we create the new feature branch for the Adventure (Activity) and Feedback implementation?

**Verified Repository State (as of 2026-12-08)**:
- `main` is at commit `3da56b3` (`admin update`).
- `feature/trek` is at commit `8135727` (`fixed ui in trek page and home page`), **2 commits ahead of `main`**.
- Those 2 commits on `feature/trek` modify **22 files** (`+3372 / -286`), including shared files that both new features will touch: `components/Navbar.tsx`, `components/DiscoveryLinks.tsx`, `components/CategoryCircles.tsx`, `components/admin/TrekBuilder.tsx`, `lib/treks/store.ts`, `lib/admin-errors.ts`, and `components/treks/*`.

**Options**:
| Option | How It Works | Pros | Cons / Risks |
|---|---|---|---|
| **Option A: Branch from `feature/trek`** | `git checkout -b feature/adventure-feedback feature/trek` | Includes all latest UI fixes (`Navbar`, `DiscoveryLinks`, `CategoryCircles`, Trek detail UI, `lib/admin-errors.ts`); zero duplicate work or later merge conflicts on shared homepage/nav files. | New branch carries `feature/trek` commits with it — meaning either `feature/trek` merges to `main` first, or merging the new branch brings `feature/trek` along too. |
| **Option B: Branch from `main`** | `git checkout -b feature/adventure-feedback main` | Strictly isolated from `feature/trek` so these features can deploy independently even if `feature/trek` stays unmerged. | Will conflict later with `feature/trek` on `Navbar.tsx`, `DiscoveryLinks.tsx`, `CategoryCircles.tsx`, and `CreatePackageChoice.tsx`; misses the latest UI polish while developing locally. |
| **Option C: Split into two branches** | `feature/adventures` and `feature/feedback` (branched from your chosen base) | Smaller, independently reviewable PRs for Adventure vs Feedback. | Slightly more git/migration coordination across two branches. |

**Owner's Answer for D0**: ___________________________________

---

## D1 — Public URL & Product Terminology: `/adventures` or `/activities`?

**Question**: What URL path, UI label, and internal classification label should we use for the new standalone section?

| Option | Public URL | Nav Label | Enum Value (`ProductKind`) |
|---|---|---|---|
| **Option A (Recommended)** | `/adventures` & `/adventures/[slug]` | `Adventures` | `ACTIVITY` (or `ADVENTURE`) |
| **Option B** | `/activities` & `/activities/[slug]` | `Activities` | `ACTIVITY` |

**Owner's Answer for D1**: ___________________________________

---

## D2 — Data Model Architecture: Sidecar on `Trip` vs Completely Separate `Activity` Model?

**Question**: Should standalone activities reuse `Trip` + `TripPackage` + `Booking` via StayLocal's Sidecar Pattern (just like Treks do with `TrekContent`), or create a completely separate top-level `Activity` + `ActivityBooking` table?

| Option | Description | Trade-offs |
|---|---|---|
| **Option A: Sidecar Pattern on `Trip` (Recommended)** | Add `ACTIVITY` to `ProductKind`, plus `ActivityContent`, `ActivitySession`, `ActivityEnquiry` linked to `Trip` & `Booking`. | Fully aligns with `docs/codebase-handbook/05-system-design-and-principles.md`. Reuses `Booking`, `/admin/bookings`, unified feedback automation, slug uniqueness, and `TripPackage` options. Zero duplicated booking tables. |
| **Option B: Separate Standalone Tables** | Independent `Activity` and `ActivityBooking` tables unrelated to `Trip` / `Booking`. | Clean separation from `Trip`, but duplicates `/api/bookings`, admin bookings tables, image/slug rules, and requires polymorphic feedback target handling. |

**Owner's Answer for D2**: ___________________________________

---

## D3 — Activity Booking Flow: Enquiry-First or Instant Online Payment?

**Question**: When a user books an independent adventure activity (bungee jumping, paragliding, ziplining, etc.), should they submit a StayLocal **enquiry** (consistent with Treks & Tours) or pay online immediately?

| Option | Effort | Behavior |
|---|---|---|
| **Option A: Enquiry-First (Recommended for MVP)** | Low–Medium | Same trusted StayLocal model as `/treks` and `/trip`: selects variant/date/slot/participants, sees live INR total, submits enquiry to `POST /api/bookings`; StayLocal team confirms slot availability and collects payment. |
| **Option B: Online Payment Gateway (Razorpay / Stripe)** | High (+15–25 hrs) | Requires payment gateway account, webhooks, refund state machine, GST/invoice handling, and security audit. Out of current codebase scope. |

**Owner's Answer for D3**: ___________________________________

---

## D4 — Email Provider for Automated Feedback Links

**Question**: Which transactional email service should send the post-completion feedback link emails?

| Option | Setup & Cost | Reliability |
|---|---|---|
| **Option A: Resend (`resend` SDK or REST API) (Recommended)** | Simple API key (`RESEND_API_KEY`), verified sender domain (`staylocal.in`), generous free tier, ideal for Vercel serverless. | Very high deliverability, clean bounce/ID tracking. |
| **Option B: SMTP / Nodemailer (e.g., Zoho Mail / Google Workspace / AWS SES)** | Uses `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`. | Good if you already have workspace SMTP credentials, though Vercel serverless works cleaner over HTTP APIs. |
| **Option C: Link Generation + Manual Copy Only (No Auto-Email yet)** | Zero external credentials needed. | Defeats the automated email requirement unless used strictly as a fallback when no provider key is set. |

**Owner's Answer for D4**: ___________________________________

---

## D5 — What Triggers the Feedback Email?

**Question**: When should the automated feedback email be dispatched?

| Option | Behavior | Trade-offs |
|---|---|---|
| **Option A: Admin "Mark Completed" Button (Recommended)** | Admin clicks **Mark Completed** in `/admin/bookings` after verifying the trek/tour/activity actually occurred → status becomes `completed` and email sends immediately. | Zero risk of emailing customers whose trip was rescheduled/cancelled or who dropped out. Exact human control. |
| **Option B: Admin Button + Scheduled Daily Cron** | Same manual button, PLUS an optional daily Vercel Cron checking confirmed bookings whose departure/end date passed yesterday. | Automated for trek departures with explicit `endDate`, though tours/activities with fuzzy `month` strings still need manual completion. |

**Owner's Answer for D5**: ___________________________________

---

## D6 — Customer Email Handling on Bookings

**Question**: Right now, `email` is **optional** on StayLocal enquiry forms (`lib/validation.ts:L46`), so some bookings arrive with `email = ""`. How should we handle missing emails for the feedback workflow?

| Option | Behavior |
|---|---|
| **Option A: Make Email Required on All Enquiry Forms + Admin Fallback (Recommended)** | Require valid email on new Trek, Tour, and Activity enquiry forms going forward. For older/WhatsApp bookings missing an email, Admin can enter an email when clicking "Mark Completed" or copy the generated `/feedback?token=...` link. |
| **Option B: Keep Email Optional on Forms** | Less form friction, but admins will frequently need to enter the email manually at completion time or paste the feedback link via WhatsApp. |

**Owner's Answer for D6**: ___________________________________

---

## D7 — Where Should Submitted Feedback Be Shown?

**Question**: After a customer submits feedback on `/feedback`, should it stay internal to `/admin/feedback` or also appear publicly on the site?

| Option | Behavior |
|---|---|
| **Option A: Admin-Only First, With Moderation Flag Ready (Recommended)** | Store `isPublic` (default `false`) + `consentToPublish` checkbox on `/feedback`. Visible only in `/admin/feedback` during Phase 1; easily surfaced on Activity/Trek/Tour/Home pages in Phase 2 once enough reviews accumulate. |
| **Option B: Immediately Display Approved Reviews Publicly** | Also add a "Traveller Reviews" section + average rating badge on Activity/Trek/Tour detail pages (only showing reviews where customer gave consent AND admin clicked Approve). |

**Owner's Answer for D7**: ___________________________________

---

## D8 — Feature Flags & Database Rollout

**Question**: Should both new features be gated behind additive environment flags (`ADVENTURE_SYSTEM_ENABLED=1`, `FEEDBACK_SYSTEM_ENABLED=1`) just like `TREK_SYSTEM_ENABLED=1`?

- **Option A (Recommended)**: Yes — ensures zero impact on production until the SQL upgrade (`prisma/upgrades/...sql`) is verified and applied to Neon PostgreSQL (and Preview DB if Vercel Preview is enabled).
- **Option B**: Ship unconditionally enabled (requires applying the DB upgrade *before* merging/deploying).

**Owner's Answer for D8**: ___________________________________

---

## Decision Summary Table

| # | Topic | Status | Recommended Default |
|---|---|---|---|
| **D0** | Base branch (`feature/trek` vs `main`) | 🔴 **Owner Must Decide** | *No default — explicitly reserved for owner* |
| **D1** | Route & terminology | ⬜ Pending | `/adventures` + `ProductKind.ACTIVITY` |
| **D2** | Data architecture | ⬜ Pending | Sidecar Pattern on `Trip` |
| **D3** | Activity booking mode | ⬜ Pending | Enquiry-first (consistent with Treks/Tours) |
| **D4** | Email provider | ⬜ Pending | Resend (`RESEND_API_KEY`) |
| **D5** | Feedback email trigger | ⬜ Pending | Admin "Mark Completed" action |
| **D6** | Customer email field | ⬜ Pending | Required on new forms + Admin fallback |
| **D7** | Public review display | ⬜ Pending | Admin dashboard first (`consentToPublish` + moderation ready) |
| **D8** | Feature flags | ⬜ Pending | Flag-gated until additive SQL migration is applied |
