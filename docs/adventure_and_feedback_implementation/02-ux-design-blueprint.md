# UX & User Flow Design Blueprint

> **Document**: `02-ux-design-blueprint.md`
> **Phase**: Pre-implementation (Design Specification)
> **Last updated**: 2026-12-08

---

## 1. Visual Identity Continuity

All new pages and components preserve StayLocal's established editorial aesthetic (`app/globals.css`):
- **Palette**: Warm ivory background (`--bg: #FAFAF8`), cream highlights (`--bg-cream: #F3EEE3`), crisp white cards (`#FFFFFF`), StayLocal emerald (`--green: #1D9E75`, `--green-dark: #0d6b50`), ink text (`#1a1a1a`), and subtle warm borders (`--border: #EAE8E4`).
- **Typography**: `Playfair Display` (`--font-playfair`) for editorial titles and hero headlines; `DM Sans` (`--font-dm-sans`) for specs, forms, pricing, and metadata.
- **Interaction Style**: Calm, trustworthy, transparent — clear Indian Rupee pricing (`₹`), upfront eligibility & safety rules, and zero visual clutter.

---

## 2. Feature 1 — Dedicated Adventure (Activity) Experience

### 2.1 Discovery & Entry Points
1. **Top Navbar (`components/Navbar.tsx`)**:
   - Add `Adventures` (or `Activities`, per Decision D1) alongside `Treks` and `Tours`: `Home | Treks | Tours | Adventures | About | Contact`.
2. **Homepage Discovery Strip (`components/DiscoveryLinks.tsx`)**:
   - Expand the 3-column editorial strip cleanly to 4 items separated by `1px solid #e0ddd7` dividers:
     - **Treks** (`Himalayan trails`)
     - **Tours** (`Curated journeys`)
     - **Adventures** (`Independent activities`) → `/adventures`
     - **All trips** (`Browse everything`)
3. **Footer (`components/Footer.tsx`)**:
   - Add `Adventures` link to the `EXPLORE` column.
4. **Independent Access Guarantee**:
   - Users landing directly on `/adventures` or `/adventures/[slug]` can select an activity, pick a date/slot/participant count, and submit an enquiry/booking **with zero dependency on any Trek or Tour**.

### 2.2 Public Adventure Listing Page (`/adventures`)

```
+-------------------------------------------------------------------+
|  Navbar                                                           |
+-------------------------------------------------------------------+
|  HERO BANNER                                                      |
|  Eyebrow: STAYLOCAL ADVENTURES                                    |
|  H1: Feel the rush, booked on its own terms.                      |
|  Subcopy: Paragliding, bungee jumping, ziplining, sky cycling —   |
|           bookable independently, no full tour required.          |
+-------------------------------------------------------------------+
|  FILTER BAR (Query-param Server Filter + Instant Reset)           |
|  [ Category: All ▾ ] [ Location: All ▾ ] [ Thrill: All ▾ ] [₹ ▾]  |
+-------------------------------------------------------------------+
|  ACTIVITY GRID (1 col mobile / 2 col tablet / 3 col desktop)      |
|  +------------------+  +------------------+  +------------------+ |
|  | [Photo 16:10]    |  | [Photo 16:10]    |  | [Photo 16:10]    | |
|  | Badge: High Thrill  | Badge: Moderate  |  | Badge: Beginner  | |
|  | RISHIKESH        |  | BIR BILLING      |  | MANALI           | |
|  | 83m Bungee Jump  |  | Tandem Paraglide |  | Sky Cycling      | |
|  | ~45 mins · 14+ y |  | ~25 mins · 12+ y |  | ~20 mins · 10+ y | |
|  | from ₹3,550/head |  | from ₹2,999/head |  | from ₹1,800/head | |
|  +------------------+  +------------------+  +------------------+ |
+-------------------------------------------------------------------+
|  INDEPENDENT BOOKING CALLOUT ("No tour needed — book just the jump")|
+-------------------------------------------------------------------+
```

**Card Information Hierarchy**:
- 16:10 photo (`TrekPhoto`-style responsive `next/image`)
- Thrill / Difficulty pill (`Beginner Friendly`, `Moderate`, `High Thrill`, `Extreme`)
- Activity Type & Location eyebrow (`BUNGEE JUMPING · RISHIKESH`)
- Activity Title (`Playfair Display`)
- Key single-line operational spec (`Duration: ~45 mins · Age 14–45 · 40–110 kg`)
- Transparent starting price (`from ₹3,550 / person` or `Enquire for pricing`)

### 2.3 Public Adventure Detail Page (`/adventures/[slug]`)

Because activities are short-duration, safety-critical, and location-anchored (unlike 6-day Himalayan treks), the detail page uses an activity-specific layout rather than forcing day-by-day trail cards:

| Order | Section | Contents |
|---|---|---|
| 1 | **Breadcrumb & Hero** | `Home / Adventures / {Title}`, full-width hero image, category + location chip, H1 title, tagline, highlight pills, primary CTA (`Book this activity ↓`). |
| 2 | **4-Tile Quick Spec Bar** | White elevated cards (matching the improved Trek essentials visibility): **Duration** (`~45 mins`), **Thrill Level** (`High Thrill`), **Weight Limit** (`40–110 kg`), **Minimum Age** (`14+ yrs`). |
| 3 | **Activity Essentials Panel** | **Reporting Point / Launch Site**, **Reporting Window** (e.g., `9:00 AM – 4:00 PM`), **Best Months / Weather Dependency**, **Safety Certification** (e.g., `SANZ / Certified Jump Masters`). |
| 4 | **Main 2-Column Layout** | Left column: detailed content; Right column: sticky `ActivityBookingForm` (desktop) + fixed mobile bottom bar. |
| 5 | **Overview & Step-by-Step Experience Flow** | Brief narrative + compact 3–5 step timeline (e.g., `1. Check-in & weigh-in → 2. Gear & harness briefing → 3. Platform jump → 4. Certificate & video`). Replaces multi-day trek itinerary. |
| 6 | **Package / Add-on Options** | Cards for independent variants (e.g., *Jump Only*, *Jump + GoPro Reel*, *Combo: Bungee + Giant Swing*). Selecting an option pre-selects it in the booking sidebar. |
| 7 | **Eligibility, Medical & Safety Rules** | Clear, scannable checklist: Age bounds, Weight bounds, Contraindications (heart condition, pregnancy, back/knee surgery, high BP), Attire/footwear rules, Weather cancellation policy. |
| 8 | **Inclusions / Exclusions & What to Carry** | 2-column green/amber checklist + Government ID / clothing reminders. |
| 9 | **Photo Gallery & FAQs** | Interactive photo strip (hover-to-pause, no pause button clutter) + native `<details>` FAQ accordion. |
| 10 | **Independent Activity Booking Form (Sidebar / Mobile Sheet)** | Option selector, Preferred Date, Preferred Time Slot (Morning / Midday / Afternoon or specific `ActivitySession`), Participants (`1–20`), Name, Phone, Email (see Decision D6), Notes, live price calculation, and WhatsApp fallback if `enquiryOnly`. |

---

## 3. Feature 2 — Post-Completion Feedback Flow & Feedback Page

### 3.1 End-to-End Customer & Admin Journey

```
[1] Customer submits enquiry / booking for Trek, Tour, or Activity
        │
[2] Admin confirms booking (/admin/bookings -> "Confirm")
        │
[3] Trip / Trek / Activity finishes
        │
[4] Admin clicks "Mark Completed" in /admin/bookings
    (or automatic trigger on end-date if Decision D5 enables cron)
        │
        ├──> Booking status -> "completed" (completedAt timestamp recorded)
        ├──> FeedbackInvite created (single-use random token -> SHA-256 stored)
        ├──> IF booking.email present:
        │       System sends branded email with unique link:
        │       https://staylocal.buddytechlabs.com/feedback?token=<RAW_TOKEN>
        └──> IF booking.email missing:
                Admin modal/panel prompts to enter customer email & send,
                OR copy the direct one-time feedback URL to share on WhatsApp.
        │
[5] Customer opens link -> lands on /feedback?token=<RAW_TOKEN>
        │
        ├──> Invalid / Expired / Already Submitted -> friendly calm message + WhatsApp/Home CTA
        └──> Valid Invite -> displays personalized Trip/Trek/Activity context + Feedback Form
        │
[6] Customer submits rating & review -> POST /api/feedback
        │
        ├──> Feedback saved, Invite marked used (single-use enforced)
        └──> Thank-you screen displayed ("Thank you for travelling with StayLocal!")
```

### 3.2 Feedback Email Design (HTML + Plain Text)

- **Subject**: `How was your ${productTitle}? Share your feedback with StayLocal`
- **Sender**: `StayLocal <feedback@staylocal.in>` (or configured verified sender)
- **Layout**: Clean, single-column editorial card (`max-width: 560px`) matching `--bg` / `--green`:
  - StayLocal header wordmark
  - Greeting: `Hi ${customerName},`
  - Context line: `We hope you had a memorable time on ${productTitle} (${productKindLabel}). Your honest feedback helps us improve every trip and guide future travellers.`
  - Primary CTA button (`#1D9E75`, pill rounded): **`Share Your Feedback →`** linking to `${siteUrl}/feedback?token=${token}`
  - Fallback plain URL below the button
  - Expiry note (`This link stays active for 30 days and works once.`) + WhatsApp/support contact footer.

### 3.3 Dedicated Public Feedback Form Page (`/feedback`)

Clean, distraction-free page (`Navbar` + centered card max-width `640px` + `Footer`), `robots: noindex, nofollow`.

**States Handled**:
1. **Valid Token**:
   - **Header**: Badge (`Trek` / `Tour` / `Adventure Activity`), Product Title (`Kedarkantha Winter Trek` or `83m Bungee Jump, Rishikesh`), Customer greeting (`Hi Aarav — thank you for travelling with us`), Completion/trip date summary.
   - **Form Fields**:
     - **Overall Rating** (`1–5` interactive stars, required, accessible keyboard/radio buttons)
     - **Highlight Prompt / Quick Rating Aspects** (3 optional 1–5 mini ratings tailored politely: *Guide & Crew Support*, *Safety & Organization*, *Value for Money*)
     - **Headline / Short Summary** (optional, e.g., `"Unforgettable morning jump!"`, max 150 chars)
     - **Detailed Feedback** (textarea, required, min 10 / max 2000 chars: *"What stood out, and what could we do better?"*)
     - **Would you recommend StayLocal?** (`Yes` / `Maybe` / `No`, optional toggle)
     - **Permission to feature review** (explicit unchecked-by-default checkbox: *"Yes, StayLocal may display my first name and review on the website"*)
   - **Submit CTA**: `Submit Feedback` (disabled while submitting, inline validation errors, optimistic lock/single-use protection).
2. **Submitted Confirmation**:
   - Warm thank-you card with rating summary and links back to `/treks`, `/tours`, `/adventures`.
3. **Already Submitted**:
   - `"We've already received your feedback for this trip — thank you again!"` (never reveals stored review data to anyone holding an old link).
4. **Missing / Invalid / Expired Token**:
   - Calm message explaining the link is invalid or expired, with a button to contact StayLocal on WhatsApp or return home.

### 3.4 Admin UI Additions

1. **Admin Bookings Table (`/admin/bookings`)**:
   - Filter pills: `All | Pending | Confirmed | Completed | Cancelled`
   - Updated status badge styling (`completed`: soft blue/teal badge `#e0f2fe` / `#075985`)
   - `BookingActions`:
     - When `pending`: `Confirm` | `Cancel`
     - When `confirmed`: `Mark Completed` | `Cancel`
     - When `completed`: Shows invite badge (`Invite Sent`, `Feedback Received ✓`, `Send Failed — Retry`, or `No Email — Add / Copy Link`).
     - If customer email is blank when clicking `Mark Completed`, inline popover lets admin enter email before sending OR mark completed without email and copy the generated link for WhatsApp.
2. **Admin Feedback Page (`/admin/feedback`)**:
   - Summary KPI cards: Total Responses, Average Rating, Response Rate (`Submitted / Invites Sent`), Pending Moderation.
   - Filterable table by Product Kind (`All`, `Trek`, `Tour`, `Activity`) and Rating (`1–5`).
   - Detail drawer / expandable row showing full comments, aspect ratings, booking reference, and (if public testimonials are enabled) an **Approve for Website / Hide** toggle.
