# UX Design Blueprint & UI Mockup

> **Document**: `02-ux-blueprint-and-ui-mockup.md`
> **Owner Alignment**: **Owner reviewed and agreed with the proposed UI concept and StayLocal theme**
> **Last updated**: 2026-12-14

---

## 1. Visual Mockup (StayLocal Theme)

The mockup below illustrates the Desktop Feedback + Branded Photo Studio (`/feedback?token=...`), Post-Submit Share Hub, Mobile responsive layout, and StayLocal Brand Palette (`#FAFAF8`, `#F5F2EA`, `#1D9E75`, `#0d6b50`, `#E8F5F0`, `#F59E0B`):

![StayLocal Feedback Form & Branded UGC Photo Studio UI](staylocal_feedback_ugc_showcase.jpg)

---

## 2. End-to-End Customer & Admin Journey

```
[1] Admin marks a confirmed Booking (Tour / Trek / Adventure) as "Completed" in /admin/bookings
       │
       ├── If customer email missing -> inline modal prompts Admin to enter email OR copy 1-time link
       └── System creates FeedbackInvite (SHA-256 hashed 256-bit token, 30-day expiry) & emails link
       ▼
[2] Customer clicks link -> /feedback?token=<RAW_TOKEN>
       │
       ├── Invalid / Expired / Already Submitted -> calm status card (zero customer data leaked)
       └── Valid -> personalized greeting + completed trip badge + Feedback & Photo Studio
       ▼
[3] Customer fills Ratings + Review + Optional Photos (0–4 photos via Gallery or Mobile Camera)
       │
       ├── Live HTML5 <canvas> preview across 3 StayLocal templates:
       │     1. Emerald Stamp (deep forest footer bar + StayLocal logo + tagline + @handle)
       │     2. Polaroid Story (warm ivory frame + handwritten-feel serif caption)
       │     3. Summit Frame (sleek editorial corner badge + high-contrast trip strip)
       ▼
[4] Customer clicks "Submit Feedback & Create Card"
       │
       ├── Client compresses & uploads selected branded/photo cards via POST /api/feedback/media
       ├── POST /api/feedback saves Feedback + links FeedbackMedia + marks invite used (Serializable tx)
       ▼
[5] Post-Submit Share Hub (immediate thank-you state + /share/[shareId] public OG card)
       │
       ├── Download Keepsake (JPEG)
       ├── Share via Device (native mobile Web Share API with JPEG file attached)
       ├── Copy Caption & @staylocal Tag (1-click clipboard copy)
       └── Platform Share Buttons: WhatsApp, Instagram (Download + Copy guide), X, Facebook, LinkedIn
       ▼
[6] Admin Moderation (/admin/feedback)
       └── View invite delivery status, inspect ratings & uploaded photos, approve/hide public UGC
```

---

## 3. Screen-by-Screen Details

### 3.1 Desktop Feedback & Photo Studio (`/feedback?token=...`)
- **Header**: Mint context pill (`COMPLETED ADVENTURE · RISHIKESH` / `COMPLETED TREK · KEDARKANTHA`), `Playfair Display` headline (`"Hi Aarav, how was your journey?"`).
- **Left Card (Feedback Form)**:
  - Interactive 5-star Overall Rating (`1–5`, required).
  - Compact 5-star aspect rows: *Guide & Crew*, *Safety*, *Value* (optional).
  - Short headline + detailed comment textarea.
  - **Two explicit opt-in checkboxes (default unchecked in production code)**:
    1. *"Yes, StayLocal may display my first name and review publicly."*
    2. *"Yes, StayLocal may feature my travel photos (non-exclusive promotional use)."*
- **Right Cream Card (`Travel Keepsake Studio`, `#F5F2EA`)**:
  - **Choose Gallery** (`multiple`, `accept="image/jpeg,image/png,image/webp"`) & **Use Camera** (`capture="environment"` for mobile rear camera).
  - Thumbnail strip (`max 4 photos`).
  - Template selector pills (**Emerald Stamp**, **Polaroid Story**, **Summit Frame**) + optional tagline selector.
  - Live `4:5` (`1080×1350`) card preview showing photo + StayLocal logo + trip title + tagline + `@staylocal` handle.
  - Primary emerald CTA: **Submit Feedback & Create Card**.

### 3.2 Post-Submit Share Hub
- Mint confirmation alert: `"Thank you, Aarav! Your feedback is saved."`
- Displays generated keepsake card(s) with:
  - **Download Keepsake (JPEG)**
  - **Share via Device** (shown when `navigator.canShare({ files })` is true on mobile)
  - **Copy Caption & `@staylocal` Tag**
  - **WhatsApp**, **Instagram**, **X**, **Facebook**, **LinkedIn** share buttons (using `/share/[shareId]` Open Graph URLs + copied/pre-filled handle text where supported).
