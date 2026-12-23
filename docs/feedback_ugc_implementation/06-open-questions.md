# Open Questions for Owner Before Coding Begins

> **Document**: `06-open-questions.md`
> **Branch**: `feature/feedback`
> **Status**: 🔴 OWNER ANSWERS REQUIRED BEFORE STARTING CODE IMPLEMENTATION
> **Last updated**: 2026-12-14

---

## Q1 — Official Social Media Handles & Taglines for Branded Templates

**Question**: Which exact social media handles, profile URLs, and default tagline(s) should be baked into the generated keepsake templates and copy-able share captions?

- **Suggested Defaults**:
  - Visible handle watermark: `@staylocal.in` (or your exact Instagram / X handle)
  - Website link on card: `staylocal.in` / `staylocal.buddytechlabs.com`
  - Tagline presets for customer selection:
    1. *"Beyond the Ordinary"*
    2. *"Thoughtfully Planned. Unforgettably Lived."*
    3. *"Travel Deeper. StayLocal."*

**Owner's Answer**: ___________________________________

---

## Q2 — Transactional Email Provider & Trigger Behavior

**Question**:
1. Should we integrate **Resend** (`RESEND_API_KEY` + verified sender e.g. `feedback@staylocal.in`) or **SMTP/Nodemailer**?
2. Should the email send automatically when Admin clicks **Mark Completed** in `/admin/bookings` (recommended), or also run a daily scheduled cron job after departure/activity end dates?

**Owner's Answer**: ___________________________________

---

## Q3 — Customer Email Requirement on Bookings

**Question**: Currently `email` is **optional** on StayLocal enquiry forms (`lib/validation.ts:L46`), so some bookings arrive without an email address. Should we:
- **Option A (Recommended)**: Make `email` required on all new Trek, Tour, and Adventure booking/enquiry forms going forward, while also keeping an Admin email prompt + copyable feedback link fallback in `/admin/bookings` for older or WhatsApp bookings?
- **Option B**: Keep `email` optional on public forms and rely on Admin entering the email or sending the copied link on WhatsApp when marking completed?

**Owner's Answer**: ___________________________________

---

## Q4 — UGC Image Storage Policy (`@vercel/blob`)

**Question**: When a customer uploads a photo and generates a branded template card:
- **Option A (Recommended)**: Store **only the final branded JPEG keepsake** (`~150–300 KB`) in Vercel Blob to cut storage usage in half and prevent orphaned unbranded originals.
- **Option B**: Store **both** the unbranded original photo and the branded keepsake card (2× storage, useful only if admin later wants raw high-res photos without StayLocal overlays for separate marketing ads).

**Owner's Answer**: ___________________________________

---

## Q5 — Public Display & Moderation Rules for Reviews & Photos

**Question**:
1. Should `/share/[shareId]` (for the customer's own social link previews) work immediately once the customer submits their feedback, while Admin retains a one-click **Reject / Take Down** button in `/admin/feedback` — OR wait for explicit Admin approval before `/share/[shareId]` loads?
   - *Note*: If `/share/[shareId]` waits for Admin approval, WhatsApp/X/LinkedIn/Facebook link previews won't display the image immediately when the customer shares right after submitting! Letting the customer's own `/share/[shareId]` work immediately upon submission (with Admin takedown moderation) while requiring explicit **Admin Approval** before surfacing testimonials/photos on StayLocal's **public trip/trek/adventure pages** gives the best of both worlds.
2. Do you want approved reviews & UGC photos shown publicly on `/treks/[slug]`, `/adventures/[slug]`, and `/trip/[slug]` in this same branch, or stored in `/admin/feedback` first?

**Owner's Answer**: ___________________________________

---

## Q6 — Feature Flag & Privacy Policy Updates

**Question**: Confirm gating the new routes/flows behind `FEEDBACK_SYSTEM_ENABLED=1` (consistent with `TREK_SYSTEM_ENABLED` and `ADVENTURE_SYSTEM_ENABLED`) and updating `/privacy` (`app/privacy/page.tsx`) with plain-English UGC photo consent and deletion-request wording before production rollout.

**Owner's Answer**: ___________________________________
