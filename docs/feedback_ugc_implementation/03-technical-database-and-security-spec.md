# Technical, Database & Security Specification

> **Document**: `03-technical-database-and-security-spec.md`
> **Follows**: `docs/codebase-handbook/05-system-design-and-principles.md`, `09-database-architecture.md`, `12-backend-development-guide.md`, `13-coding-standards.md`, `17-security-analysis.md`
> **Last updated**: 2026-12-14

---

## 1. Database Schema Changes (Additive Only)

### 1.1 Model Relationships

```mermaid
erDiagram
    Booking ||--o{ FeedbackInvite : "1..N invites (SHA-256 tokenHash)"
    Booking ||--o| Feedback : "0..1 feedback submission"
    FeedbackInvite ||--o| Feedback : "0..1 submitted via invite"
    FeedbackInvite ||--o{ FeedbackMedia : "0..4 uploaded keepsakes"
    Feedback ||--o{ FeedbackMedia : "attached on submit"
    Trip ||--o{ Feedback : "optional trip link (SetNull)"
```

### 1.2 Planned Prisma Additions (`prisma/schema.prisma`)
1. **`Booking`**: add `completedAt DateTime?`, `feedbackInvites FeedbackInvite[]`, `feedback Feedback?`.
2. **`FeedbackInvite`**:
   - `id String @id @default(cuid())`
   - `bookingId Int` (`FK` -> `Booking`, `onDelete: Restrict`)
   - `tokenHash String @unique` (SHA-256 hex of 32 random bytes; raw token never persisted)
   - `recipientEmail String @default("")`
   - `deliveryStatus String @default("PENDING")` (`PENDING | SENT | FAILED | SKIPPED_NO_EMAIL`)
   - `deliveryError String @default("")`, `providerMsgId String @default("")`, `sentAt DateTime?`
   - `expiresAt DateTime`, `usedAt DateTime?`, `revokedAt DateTime?`, `createdAt DateTime @default(now())`
3. **`Feedback`**:
   - `id Int @id @default(autoincrement())`
   - `bookingId Int @unique`, `inviteId String? @unique`, `tripId Int?` (`onDelete: SetNull`)
   - `tripSlug String`, `productKind String` (`TREK | TOUR | ACTIVITY | LEGACY`), `customerName String`
   - `ratingOverall Int` (`1..5`), `ratingGuide Int?`, `ratingSafety Int?`, `ratingValue Int?`
   - `headline String @default("")`, `comment String`, `wouldRecommend String @default("")`
   - `consentToPublish Boolean @default(false)`
   - `consentToFeaturePhotos Boolean @default(false)`
   - `moderationStatus String @default("PENDING")` (`PENDING | APPROVED | REJECTED`)
   - `submittedAt DateTime @default(now())`
4. **`FeedbackMedia`**:
   - `id String @id @default(cuid())`
   - `inviteId String` (`FK` -> `FeedbackInvite`, `onDelete: Cascade`)
   - `feedbackId Int?` (`FK` -> `Feedback`, `onDelete: SetNull`)
   - `shareId String @unique` (unguessable random public slug for `/share/[shareId]`)
   - `templateKey String`, `tagline String @default("")`
   - `brandedUrl String`, `width Int`, `height Int`, `byteSize Int`
   - `shareEnabled Boolean @default(false)` (activated only when `POST /api/feedback` completes)
   - `moderationStatus String @default("PENDING")` (`PENDING | APPROVED | REJECTED`)
   - `createdAt DateTime @default(now())`

### 1.3 Additive SQL Upgrade (`prisma/upgrades/202612XX_feedback_ugc_system.sql`)
- `ALTER TABLE "Booking" ADD COLUMN IF NOT EXISTS "completedAt" TIMESTAMP(3);`
- `CREATE TABLE IF NOT EXISTS` for `FeedbackInvite`, `Feedback`, `FeedbackMedia` + indexes + FKs + `CHECK` constraints (`ratingOverall BETWEEN 1 AND 5`, sub-ratings `IS NULL OR BETWEEN 1 AND 5`, valid `deliveryStatus` and `moderationStatus` enums).

---

## 2. Image Pipeline: Hybrid Client `<canvas>` + Server `sharp`

### Why Hybrid Instead of Pure Server SVG Compositing?
Serverless Linux containers on Vercel often omit custom fonts like `Playfair Display`, causing fallback font glitches if SVG text is rendered server-side.

**Recommended Flow**:
1. **Client Pre-Resize & Branded Render (`<canvas>`)**:
   - Customer selects gallery photos or captures from mobile camera (`capture="environment"`).
   - Browser downscales large 12MP camera JPEGs (>4 MB) before upload so requests stay comfortably beneath Vercel's `4.5 MB` serverless body limit.
   - Browser draws the `1080×1350` branded template onto `<canvas>` using already-loaded `Playfair Display` & `DM Sans` fonts + StayLocal SVG logo (`app/icon.svg`), giving **zero-latency live switching** and pixel-accurate output.
2. **Server Authoritative Validation (`POST /api/feedback/media`)**:
   - Authenticates via `FeedbackInvite` token (verifies active, unexpired, unrevoked, unused).
   - Enforces per-invite DB cap (`max 4` uploads per invite).
   - Runs existing `readImage()` (4 MB stream limit) + `sharp` pipeline:
     - Verifies magic bytes (`jpeg/png/webp`), rejects animated images and >25MP decompression bombs (`limitInputPixels: 25_000_000`).
     - Strips **all EXIF / GPS / camera device metadata** (no `.withMetadata()`).
     - Normalizes dimensions (`max 1080×1350`) and encodes high-compatibility `image/jpeg` (quality `88`).
   - Uploads to Vercel Blob under `feedback-ugc/${invite.id}/${randomUUID()}.jpg` and creates `FeedbackMedia` (`shareEnabled: false` until form submit).

---

## 3. API & Route Architecture

| Endpoint / Route | Auth / Guard | Responsibility |
|---|---|---|
| `PATCH /api/admin/bookings/[id]` | `adminAccess('admin', req)` | Allows `confirmed -> completed`, sets `completedAt`, optionally updates blank `email`, issues `FeedbackInvite`, and triggers email outside the DB tx so mail timeouts never roll back completion. |
| `POST /api/admin/bookings/[id]/feedback-invite` | `adminAccess('admin', req)` | Resends invite email (revoking previous unused invite) or generates a fresh one-time URL for admin WhatsApp copy. |
| `GET /api/feedback?token=...` | Token hash lookup | Returns safe context (`firstName`, `tripTitle`, `productKind`, status: `valid \| used \| expired \| invalid`). Zero phone/email/price leaked. |
| `POST /api/feedback/media` | Valid unused invite token | Validates + EXIF-strips + stores branded JPEG in Vercel Blob (`max 4` per invite). |
| `POST /api/feedback` | Valid unused invite token | `z.strictObject()` validation; inside `Serializable` tx sets `invite.usedAt`, inserts `Feedback`, links submitted `FeedbackMedia` IDs, sets `shareEnabled = true`, returns `shareIds` + download URLs. |
| `GET /share/[shareId]` | Public (if `shareEnabled && moderationStatus !== 'REJECTED'`) | Lightweight Open Graph page (`og:image`, `twitter:card=summary_large_image`) so shared links on WhatsApp, X, Facebook, and LinkedIn display the branded card image + booking CTA back to StayLocal. |
| `GET` / `PATCH /api/admin/feedback` | `adminAccess('admin', req)` | Moderation dashboard: approve/reject feedback & photos; `REJECTED` immediately disables `/share/[shareId]` and optionally deletes Blob object via `del()`. |

---

## 4. Storage Cost & Security Summary

- **Storage Footprint**: Storing **only the final branded JPEG** (`~150–300 KB` each) keeps 1,000 shared cards under `~300 MB` on Vercel Blob (negligible cost). Adding a periodic cleanup or keeping `originalUrl` omitted avoids 2× duplication.
- **Privacy Protection**: Automatic EXIF GPS stripping protects customer home/location privacy; `consentToPublish` and `consentToFeaturePhotos` default to `false`; `/feedback` uses `robots: noindex, nofollow`.
- **Token Security**: 32 random bytes (`crypto.randomBytes(32)`), SHA-256 hashed in DB, single-use enforced in `Serializable` transaction, 30-day expiry.
