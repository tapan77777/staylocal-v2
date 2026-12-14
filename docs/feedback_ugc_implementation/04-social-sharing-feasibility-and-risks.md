# Social Sharing Feasibility, Platform Limitations & Mitigations

> **Document**: `04-social-sharing-feasibility-and-risks.md`
> **Last updated**: 2026-12-14

---

## 1. Platform-by-Platform Technical Feasibility Matrix

Customers expect easy sharing with StayLocal's logo, social `@handle`, and link. Below is what is **technically possible** vs **restricted by third-party social platform policies**:

| Platform | Image / Card Sharing | Automatic Caption & `@handle` / Tagging | Recommended StayLocal Implementation |
|---|---|---|---|
| **Mobile OS Web Share (`navigator.share({ files })`)** | **Supported on iOS Safari & Android Chrome**: passes the generated branded JPEG directly to native apps (WhatsApp, Instagram, X, LinkedIn, etc.). | **Not guaranteed**: Mobile target apps (especially Instagram & Facebook) frequently strip `text`/`url` when receiving a `files` payload. | Offer a **"Share via Device"** button on capable mobile browsers, paired with automatic clipboard copy of caption + `@handle`. |
| **WhatsApp** | • Mobile: native `files` share via Web Share API.<br>• Desktop & Web URL (`wa.me/?text=...`): shows rich image card preview via `/share/[shareId]` `og:image`. | **Achievable in text**: `wa.me/?text=...` reliably pre-fills tagline, StayLocal link, and mention text. | Provide both native mobile image share and `wa.me` share URL pointing to `/share/[shareId]`. |
| **X (Twitter)** | Web Intent (`twitter.com/intent/tweet`) cannot attach raw local image files without OAuth 2.0 media upload API, **but renders the branded card cleanly via `twitter:card=summary_large_image` on `/share/[shareId]`**. | **Achievable**: Intent URL cleanly pre-fills text, `@staylocal_handle`, `#StayLocal`, and `/share/[shareId]` link. | Use `twitter.com/intent/tweet?text=...&url=...` + `/share/[shareId]`. |
| **Instagram (Feed / Stories)** | **No Web Share URL exists.** Desktop web cannot open an Instagram composer directly; mobile browsers pass the downloaded/shared JPEG file via `navigator.share({ files })`. | **Not achievable automatically**: Instagram strips pre-filled text from file shares and prohibits automatic `@mention` story stickers from external websites without an authenticated Instagram Business Graph integration. | **1-Click "Prepare for Instagram"**: Downloads JPEG keepsake + copies caption (`@staylocal_handle` + trip link) + prompts mobile user to share/post. |
| **Facebook** | Web sharer (`facebook.com/sharer/sharer.php?u=...`) renders `/share/[shareId]` `og:image` preview. | **Restricted by Meta Policy**: Facebook explicitly forbids pre-filled text, quotes, or automatic `@Page` tagging via sharer URLs. | Open FB sharer with `/share/[shareId]` + provide 1-click **Copy Caption & `@handle`**. |
| **LinkedIn** | Offsite sharer (`linkedin.com/sharing/share-offsite/?url=...`) renders `/share/[shareId]` `og:image` preview. | **Restricted by LinkedIn**: Share URL supports `url` only; pre-filled text and `@company` tagging are not supported in web URLs. | Open LinkedIn sharer with `/share/[shareId]` + provide 1-click **Copy Caption & `@handle`**. |

---

## 2. How We Guarantee Organic Brand Promotion Despite API Limits

1. **Bake Branding Into the Image Pixels**: Every generated `1080×1350` keepsake visibly displays the **StayLocal mountain logo, brand name, marketing tagline, trip/activity title, and `@staylocal` social handle / URL** inside the image frame — platforms cannot strip pixels!
2. **Shareable `/share/[shareId]` OG Card Pages**: When URL-based sharing is used (WhatsApp Web, X, LinkedIn, Facebook), the link points to `/share/[shareId]`, whose `og:image` & `twitter:image` point directly to the Vercel Blob branded card so every feed post renders as a large visual StayLocal promo card with a direct booking button underneath.
3. **One-Tap "Copy Caption & `@handle`"**: Paired next to every share button so customers can paste `@staylocal` + hashtags + profile URL in one tap on Instagram, Facebook, and LinkedIn.

---

## 3. Operational Challenges & Mitigations Summary

| Challenge | Solution |
|---|---|
| **12MP Phone Camera Uploads Exceed Vercel `4.5 MB` Limit** | Client `<canvas>` pre-downscales photos (`<= 2400px`) before `POST /api/feedback/media`; server `readImage()` enforces `4 MB` stream limit. |
| **EXIF GPS Privacy Leak** | Server `sharp` re-encoding automatically strips all EXIF/GPS tags before Blob storage. |
| **Abuse / Orphaned Blob Files** | Require unused valid invite token; max 4 files/invite in DB; clean up unlinked `FeedbackMedia` blobs after invite expiry. |
| **Bookings Lacking Customer Email** | Prompt admin to enter email when marking completed, plus always generate a copyable 1-time link for WhatsApp delivery. |
| **Inappropriate UGC Content** | Explicit opt-in checkboxes + admin `REJECTED` moderation toggle that hides `/share/[shareId]` and removes Blob asset. |
