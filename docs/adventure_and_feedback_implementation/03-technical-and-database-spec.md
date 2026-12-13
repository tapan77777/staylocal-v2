# Technical & Database Specification

> **Document**: `03-technical-and-database-spec.md`
> **Phase**: Pre-implementation (Architecture & Backend Spec)
> **Follows**: `docs/codebase-handbook/05-system-design-and-principles.md`, `09-database-architecture.md`, `12-backend-development-guide.md`, `13-coding-standards.md`, `17-security-analysis.md`
> **Last updated**: 2026-12-08

---

## 1. Architectural Pattern Compliance

Both features follow StayLocal v2's **Sidecar + Layered Service Architecture**:
1. **Database**: Additive sidecar tables linked to `Trip`, `TripPackage`, and `Booking` — zero destructive edits to legacy columns.
2. **Service Layer (`lib/`)**: All Prisma queries, transactions, Zod validations, email sending, and cryptographic token logic live under `lib/activities/`, `lib/feedback/`, `lib/email/`, and `lib/booking-status.ts`.
3. **Transport Layer (`app/api/`)**: Thin Route Handlers validating input with `z.strictObject()`, authenticating with `adminAccess(permission, req)`, and delegating errors to `adminError(error)`.

```mermaid
flowchart TB
    subgraph Public ["Public Layer"]
        AdvPages["/adventures & /adventures/[slug]"]
        FeedbackPage["/feedback?token=..."]
    end

    subgraph Admin ["Admin Layer"]
        AdminChoice["/admin/trips/new?kind=activity"]
        AdminBookings["/admin/bookings (Mark Completed)"]
        AdminFeedback["/admin/feedback"]
    end

    subgraph API ["Route Handlers (app/api/)"]
        PublicBookingsAPI["POST /api/bookings (Activity branch)"]
        PublicFeedbackAPI["GET & POST /api/feedback"]
        AdminActAPI["POST /api/admin/activities & PUT /[id]"]
        AdminBookingAPI["PATCH /api/admin/bookings/[id]"]
        AdminInviteAPI["POST /api/admin/bookings/[id]/feedback-invite"]
        AdminFeedbackAPI["GET / PATCH /api/admin/feedback"]
    end

    subgraph Services ["Service Layer (lib/)"]
        ActivityService["lib/activities/* (schema, store, enquiry, seo, flags)"]
        BookingState["lib/booking-status.ts"]
        FeedbackService["lib/feedback/* (schema, store, tokens)"]
        EmailService["lib/email/* (mailer, templates)"]
    end

    subgraph DB ["PostgreSQL + External"]
        Prisma["lib/prisma.ts (assertPreviewIsolation)"]
        EmailProvider["Resend / SMTP Provider"]
    end

    AdvPages --> PublicBookingsAPI
    FeedbackPage --> PublicFeedbackAPI
    AdminChoice --> AdminActAPI
    AdminBookings --> AdminBookingAPI
    AdminBookings --> AdminInviteAPI
    AdminFeedback --> AdminFeedbackAPI

    PublicBookingsAPI --> ActivityService
    AdminActAPI --> ActivityService
    AdminBookingAPI --> BookingState
    AdminBookingAPI --> FeedbackService
    AdminInviteAPI --> FeedbackService
    PublicFeedbackAPI --> FeedbackService
    AdminFeedbackAPI --> FeedbackService
    FeedbackService --> EmailService
    ActivityService --> Prisma
    FeedbackService --> Prisma
    EmailService --> EmailProvider
```

---

## 2. Database Schema Design (`prisma/schema.prisma`)

### 2.1 Entity-Relationship Overview

```mermaid
erDiagram
    Trip ||--o| TripClassification : "kind: TREK | TOUR | ACTIVITY"
    Trip ||--o| ActivityContent : "sidecar activity config"
    Trip ||--o{ ActivitySession : "time slots / batch windows"
    Trip ||--o{ TripPackage : "variants (Solo, Combo, Video)"
    TripPackage ||--o| ActivityContent : "canonical base package"
    Booking ||--o| ActivityEnquiry : "activity booking snapshot"
    ActivitySession ||--o{ ActivityEnquiry : "optional slot link"
    Booking ||--o{ FeedbackInvite : "1..N tokenized invites (latest active)"
    Booking ||--o| Feedback : "0..1 submitted review"
    FeedbackInvite ||--o| Feedback : "0..1 submitted via invite"
```

### 2.2 Prisma Model Additions (Additive Only)

1. **Extend `ProductKind` enum**:
   ```prisma
   enum ProductKind {
     TREK
     TOUR
     ACTIVITY
   }
   ```
2. **Extend `Trip` & `TripPackage` & `Booking` relations** (nullable/relation fields only — zero changes to existing scalar columns):
   - `Trip`: add `activityContent ActivityContent?`, `activitySessions ActivitySession[]`, `activityEnquiries ActivityEnquiry[]`, `feedbacks Feedback[]`
   - `TripPackage`: add `activityContent ActivityContent?`
   - `Booking`: add `completedAt DateTime?`, `activityEnquiry ActivityEnquiry?`, `feedbackInvites FeedbackInvite[]`, `feedback Feedback?`
3. **New Activity Sidecar Models**:
   ```prisma
   model ActivityContent {
     tripId    Int         @id
     trip      Trip        @relation(fields: [tripId], references: [id], onDelete: Cascade)
     packageId Int         @unique
     package   TripPackage @relation(fields: [packageId], references: [id], onDelete: Restrict)
     config    Json        // { storageVersion: 1, content: ActivityConfig, privatePricing }
     updatedAt DateTime    @updatedAt
   }

   model ActivitySession {
     id           String            @id @default(cuid())
     tripId       Int
     trip         Trip              @relation(fields: [tripId], references: [id], onDelete: Cascade)
     key          String
     label        String            // e.g. "Morning Slot (09:00 AM)" or "Weekend Batch"
     startTime    String            @default("") // e.g. "09:00"
     endTime      String            @default("") // e.g. "11:00"
     status       String            @default("ACTIVE") // ACTIVE | PAUSED | ARCHIVED
     priceAdult   Int?
     maxGuests    Int?
     notes        String            @default("")
     updatedAt    DateTime          @updatedAt
     enquiries    ActivityEnquiry[]

     @@unique([tripId, key])
     @@index([tripId, status])
   }

   model ActivityEnquiry {
     bookingId    Int              @id
     booking      Booking          @relation(fields: [bookingId], references: [id], onDelete: Restrict)
     tripId       Int
     trip         Trip             @relation(fields: [tripId], references: [id], onDelete: Restrict)
     sessionId    String?
     session      ActivitySession? @relation(fields: [sessionId], references: [id], onDelete: Restrict)
     sessionLabel String           @default("")
     activityDate String           @default("") // YYYY-MM-DD preferred date
     priceAdult   Int

     @@index([tripId])
   }
   ```
4. **New Post-Completion Feedback Models**:
   ```prisma
   model FeedbackInvite {
     id             String    @id @default(cuid())
     bookingId      Int
     booking        Booking   @relation(fields: [bookingId], references: [id], onDelete: Restrict)
     tokenHash      String    @unique // SHA-256 hex of 32-byte random token; raw token is never persisted
     recipientEmail String    @default("")
     deliveryStatus String    @default("PENDING") // PENDING | SENT | FAILED | SKIPPED_NO_EMAIL
     deliveryError  String    @default("")
     providerMsgId  String    @default("")
     sentAt         DateTime?
     expiresAt      DateTime
     usedAt         DateTime?
     revokedAt      DateTime?
     createdAt      DateTime  @default(now())
     feedback       Feedback?

     @@index([bookingId, createdAt])
   }

   model Feedback {
     id               Int             @id @default(autoincrement())
     bookingId        Int             @unique
     booking          Booking         @relation(fields: [bookingId], references: [id], onDelete: Restrict)
     inviteId         String?         @unique
     invite           FeedbackInvite? @relation(fields: [inviteId], references: [id], onDelete: Restrict)
     tripId           Int?
     trip             Trip?           @relation(fields: [tripId], references: [id], onDelete: SetNull)
     tripSlug         String
     productKind      String          // TREK | TOUR | ACTIVITY | LEGACY
     customerName     String
     ratingOverall    Int             // 1..5
     ratingGuide      Int?            // 1..5 optional
     ratingSafety     Int?            // 1..5 optional
     ratingValue      Int?            // 1..5 optional
     headline         String          @default("")
     comment          String
     wouldRecommend   String          @default("") // YES | MAYBE | NO | ""
     consentToPublish Boolean         @default(false)
     isPublic         Boolean         @default(false)
     submittedAt      DateTime        @default(now())

     @@index([tripSlug, isPublic])
     @@index([ratingOverall, submittedAt])
   }
   ```

### 2.3 Additive SQL Upgrade Script (`prisma/upgrades/20261208_adventure_feedback.sql`)

Following `prisma/upgrades/20261102_trek_system.sql`, ship a reviewed idempotent/transactional SQL upgrade script with database `CHECK` constraints:
- `ALTER TYPE "ProductKind" ADD VALUE IF NOT EXISTS 'ACTIVITY';` *(note: in PostgreSQL `ALTER TYPE ... ADD VALUE` runs outside a `BEGIN/COMMIT` block or as its own pre-step depending on Postgres version — document and test cleanly)*
- `ALTER TABLE "Booking" ADD COLUMN IF NOT EXISTS "completedAt" TIMESTAMP(3);`
- `CREATE TABLE` statements for `ActivityContent`, `ActivitySession`, `ActivityEnquiry`, `FeedbackInvite`, `Feedback`
- `CHECK` constraints:
  - `ActivitySession_status_check`: `status IN ('ACTIVE', 'PAUSED', 'ARCHIVED')`
  - `ActivityEnquiry_price_check`: `priceAdult > 0`
  - `FeedbackInvite_status_check`: `deliveryStatus IN ('PENDING', 'SENT', 'FAILED', 'SKIPPED_NO_EMAIL')`
  - `Feedback_ratingOverall_check`: `ratingOverall BETWEEN 1 AND 5`
  - Optional sub-ratings checked `IS NULL OR BETWEEN 1 AND 5`

---

## 3. Booking Lifecycle State Machine (`lib/booking-status.ts`)

Currently (`lib/booking-status.ts:L1-12`):
```typescript
export const bookingStatuses = ['pending', 'confirmed', 'cancelled'] as const
```
**Planned Extension**:
```typescript
export const bookingStatuses = ['pending', 'confirmed', 'completed', 'cancelled'] as const
export type BookingStatus = typeof bookingStatuses[number]

export function canChangeBookingStatus(from: string, to: BookingStatus): boolean {
  if (!isBookingStatus(from)) return false
  if (from === to) return true
  if (from === 'pending') return to === 'confirmed' || to === 'cancelled'
  if (from === 'confirmed') return to === 'completed' || to === 'cancelled'
  if (from === 'cancelled') return to === 'confirmed'
  // completed bookings cannot revert to cancelled/pending to preserve feedback audit trail
  return false
}
```
*Design rationale*: Once a booking is `completed`, a feedback invite has been issued; blocking silent reversal keeps audit history consistent with `TrekEnquiry`/`FeedbackInvite` foreign keys.

---

## 4. Activity Domain (`lib/activities/`)

Mirroring `lib/treks/`:

| Module | Responsibilities |
|---|---|
| `lib/activities/flags.ts` | `activitySystemEnabled()` (`ADVENTURE_SYSTEM_ENABLED === '1'`), `activityWritesEnabled()` |
| `lib/activities/schema.ts` | Strict Zod schemas (`activityWriteSchema`, `activityContentSchema`, `activitySessionSchema`, `activityOptionSchema`), `ActivityRecord` / `AdminActivityRecord` types, `activityPublicationProblems()` quality gate |
| `lib/activities/store.ts` | `getPublishedActivities()` (`React.cache()`), `getPublishedActivity(slug)`, `readAdminActivity(id)`, `saveActivity(input, id?)` inside `Serializable` transaction with `expectedUpdatedAt` optimistic lock, slug immutability, and session/option deletion protection (`ARCHIVE`/`PAUSED` instead of hard delete) |
| `lib/activities/enquiry.ts` | `saveActivityEnquiry(tripId, data, selection)` inside `Serializable` transaction: validates published status, not `enquiryOnly`, optional `ActivitySession` belongs to `tripId` and is `ACTIVE`, checks `maxGuests`, computes `priceAdult * people` server-side, suppresses 2-minute duplicates, creates `Booking` + `ActivityEnquiry` |
| `lib/activities/seo.ts` | `activityMetadata(activity)`, `activityStructuredData(activity)` (`BreadcrumbList` + `TouristAttraction` / `Offer`), `safeJsonLd()` |

### Key Fields in `ActivityContent.config.content` (`activityContentSchema`)
- `activityType`: `'Bungee Jumping' | 'Paragliding' | 'Ziplining' | 'Sky Cycling' | 'River Rafting' | 'Rock Climbing' | 'Kayaking' | 'Other'` (string enum or bounded string)
- `hubLocation` / `reportingPoint`: exact jump/take-off site (e.g. `Mohan Chatti, Rishikesh`)
- `durationMinutes` / `durationLabel` (e.g. `45`, `"~45 mins total (15 min briefing)"`)
- `thrillLevel`: `'Beginner' | 'Moderate' | 'High Thrill' | 'Extreme'`
- `minAge`, `maxAge`, `minWeightKg`, `maxWeightKg` (explicit integer bounds, nullable if operator didn't specify)
- `reportingWindow` (e.g. `"09:00 AM – 04:00 PM"`), `bestMonths` (`string[]`)
- `safetyCertification`: operator safety standard & brief note
- `medicalRestrictions`: `string[]` (e.g. heart condition, pregnancy, recent spinal/knee surgery)
- `experienceSteps`: `{ step: number; title: string; detail: string; durationLabel: string }[]`
- `whatToCarry`: `string[]`, `inclusions`: `string[]`, `exclusions`: `string[]`, `faqs`: `{ q: string; a: string }[]`
- `hero`: `{ src: string; alt: string }`, `gallery`: `{ src: string; alt: string }[]`
- `pricingOptions`: independent options (e.g. *Jump Only*, *Jump + DSLR/GoPro*) with `sellingPrice`, `status`, `priceVerified`
- `enquiryOnly`: `boolean`, `seo`: `{ title, description, socialImage }`
- `privatePricing`: admin-only operator net rates (never returned by `getPublishedActivities()`)

---

## 5. Feedback & Email Architecture (`lib/feedback/` & `lib/email/`)

### 5.1 Cryptographic Token Security (`lib/feedback/tokens.ts`)
1. Generate 32 random bytes (`crypto.randomBytes(32).toString('base64url')`).
2. Hash with `crypto.createHash('sha256').update(rawToken).digest('hex')` and store **only `tokenHash`** in `FeedbackInvite`.
3. Never log `rawToken` in `console.log` or error logs.
4. Default expiry: `30 days` (`expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)`).
5. When generating a **new** invite (e.g., admin clicks "Resend / Regenerate Link"), mark any prior unused `FeedbackInvite` for that booking with `revokedAt = new Date()` inside a transaction so only the latest link works.

### 5.2 Email Service Abstraction (`lib/email/`)
- `lib/email/mailer.ts`:
  - Provider-agnostic `sendEmail({ to, subject, html, text }): Promise<{ ok: true; messageId: string } | { ok: false; error: string }>`.
  - Default implementation via Resend REST API (`fetch('https://api.resend.com/emails', ...)` using `RESEND_API_KEY` — avoids heavy dependencies and works natively in Next.js Node/Edge runtimes, or `@resend` SDK if approved).
  - Header-injection guard: strip `\r` and `\n` from `subject` and `to` and validate email syntax before sending.
  - Graceful missing-config handling: if `RESEND_API_KEY` / `EMAIL_FROM` is unset in local dev, return `{ ok: false, error: 'Email provider is not configured.' }` without crashing the booking update.
- `lib/email/templates/feedback-invite.ts`:
  - Renders escaped HTML + plain-text email (`escapeHtml()` on customer name and product title to prevent HTML injection in emails).

### 5.3 Completion-to-Feedback Execution Sequence

```mermaid
sequenceDiagram
    autonumber
    actor Admin
    participant UI as AdminBookings UI
    participant API as PATCH /api/admin/bookings/[id]
    participant Store as lib/feedback/store.ts
    participant DB as PostgreSQL
    participant Mailer as lib/email/mailer.ts

    Admin->>UI: Clicks "Mark Completed" (optionally supplies email)
    UI->>API: PATCH { status: "completed", customerEmail?: "..." }
    API->>API: adminAccess('admin', req) + Zod strictObject validation
    API->>DB: BEGIN Serializable Tx
    Note over DB: Verify status transition confirmed -> completed<br/>Update Booking (status='completed', completedAt=now(), email if provided)<br/>Revoke prior unused invites & INSERT FeedbackInvite (tokenHash, PENDING)
    DB-->>API: Committed + rawToken in memory only
    API->>Mailer: sendFeedbackInviteEmail(booking, rawToken)
    alt Email Sent
        Mailer-->>API: { ok: true, messageId }
        API->>DB: UPDATE FeedbackInvite SET deliveryStatus='SENT', sentAt=now(), providerMsgId
    else No Email or Provider Error
        Mailer-->>API: { ok: false, error }
        API->>DB: UPDATE FeedbackInvite SET deliveryStatus='FAILED' | 'SKIPPED_NO_EMAIL', deliveryError
    end
    API-->>UI: 200 OK { booking, inviteStatus, feedbackUrl? }
```

*Important design safeguard*: Because the PostgreSQL booking completion transaction commits **before** the external HTTP email call, an email API timeout never leaves the database holding locks or failing the status change, and the admin receives exact status + retry capability (`POST /api/admin/bookings/[id]/feedback-invite`).

---

## 6. API Endpoint Specifications

### 6.1 Public Endpoints

| Method | Path | Purpose | Validation & Guard |
|---|---|---|---|
| `POST` | `/api/bookings` | Extended to detect `productKind === 'ACTIVITY'` via `TripClassification` and route to `saveActivityEnquiry()` | `validateBooking()` + `z.strictObject` for `activitySelection: { activityDate, sessionId? }` |
| `GET` | `/api/feedback?token=...` | Validates invite token hash, checks expiry/revocation/usedAt, returns safe display context (`tripTitle`, `productKind`, `firstName`, `status: 'valid' \| 'used' \| 'expired' \| 'invalid'`) | Rate-limited lookup, never exposes PII (no phone/email/full booking) |
| `POST` | `/api/feedback` | Submits customer feedback using `rawToken` | `z.strictObject({ token, ratingOverall, ratingGuide?, ratingSafety?, ratingValue?, headline?, comment, wouldRecommend?, consentToPublish })`, `Serializable` tx sets `usedAt` + inserts `Feedback` |

### 6.2 Admin Endpoints

| Method | Path | Permission | Purpose |
|---|---|---|---|
| `POST` | `/api/admin/activities` | `content` + `req` CSRF | Create new standalone activity via `saveActivity()` |
| `PUT` | `/api/admin/activities/[id]` | `content` + `req` CSRF | Update existing activity with `expectedUpdatedAt` optimistic lock |
| `GET` | `/api/admin/activities/readiness` | `content` | Preview readiness / publication gate checks |
| `PATCH` | `/api/admin/bookings/[id]` | `admin` + `req` CSRF | Extended to accept `status: 'completed'` + optional `customerEmail` (strictly whitelisted keys via Zod) |
| `POST` | `/api/admin/bookings/[id]/feedback-invite` | `admin` + `req` CSRF | Manually generate/resend a fresh feedback invite email (with optional updated `email`) or return a one-time URL for admin WhatsApp copy |
| `GET` | `/api/admin/feedback` | `admin` | List feedback responses + aggregate stats |
| `PATCH` | `/api/admin/feedback/[id]` | `admin` + `req` CSRF | Toggle `isPublic` moderation flag (only permitted if `consentToPublish === true`) |

---

## 7. Security & Privacy Controls (`17-security-analysis.md` Compliance)

1. **No Raw Token Persistence**: Only `SHA-256(token)` is persisted. Even a database read leak cannot replay active unused links.
2. **Zero PII Leakage on `/feedback`**: `GET /api/feedback?token=...` returns only first name (e.g., `Aarav`), product title, and product type — never phone number, email address, price, or booking IDs.
3. **Consent-Gated Publishing**: `PATCH /api/admin/feedback/[id]` rejects setting `isPublic = true` (`409 Conflict`) if `feedback.consentToPublish === false`.
4. **Input & CSRF Hardening**: All mutating admin routes call `await adminAccess(role, req)` with `req` passed for Origin verification; all payloads parsed with `z.strictObject` inside `try/catch` for malformed JSON.
5. **Private Pricing Protection**: `getPublishedActivities()` strips `privatePricing` identically to `getPublishedTreks()`.
6. **Public Catalogue Integration (`lib/public-catalogue.ts` & `app/sitemap.ts`)**:
   - `publicInventoryOnly()` and `getPublicCatalogue()` must filter `ACTIVITY` items through `getPublishedActivities()` when `ADVENTURE_SYSTEM_ENABLED=1` (and hide them cleanly when disabled, just like `TREK`!).
   - `getPublicCatalogue()` sets `publicPath: '/adventures/' + trip.slug` for `ACTIVITY`.
   - `app/sitemap.ts` includes `/adventures` and `/adventures/[slug]` URLs, while `/feedback` is excluded from sitemap and tagged `robots: { index: false, follow: false }`.
