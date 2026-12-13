# Component & File Specification

> **Document**: `04-component-and-file-spec.md`
> **Phase**: Pre-implementation (File & Component Inventory)
> **Follows**: `docs/codebase-handbook/03-folder-structure.md`, `11-frontend-development-guide.md`, `13-coding-standards.md`
> **Last updated**: 2026-12-08

---

## 1. Complete Planned File Inventory

### 1.1 New Library Modules (`lib/`)

| File Path | Role | Key Exports |
|---|---|---|
| `lib/activities/flags.ts` | Feature flags | `activitySystemEnabled()`, `activityWritesEnabled()` |
| `lib/activities/schema.ts` | Zod schemas, types & quality gates | `activityWriteSchema`, `activityContentSchema`, `ActivityRecord`, `AdminActivityRecord`, `activityPublicationProblems()` |
| `lib/activities/store.ts` | Prisma repository (`cache()`) | `getPublishedActivities()`, `getPublishedActivity(slug)`, `readAdminActivity(id)`, `saveActivity(input, id?)` |
| `lib/activities/enquiry.ts` | Independent booking persistence | `saveActivityEnquiry(tripId, data, selection)` |
| `lib/activities/seo.ts` | Metadata & JSON-LD | `activityMetadata()`, `activityStructuredData()`, `safeJsonLd()` |
| `lib/feedback/flags.ts` | Feature flag | `feedbackSystemEnabled()` |
| `lib/feedback/tokens.ts` | Token generation & hashing | `createFeedbackToken()`, `hashFeedbackToken()`, `feedbackInviteExpiry()` |
| `lib/feedback/schema.ts` | Zod validation | `feedbackSubmitSchema`, `feedbackModerationSchema`, `FeedbackInput` |
| `lib/feedback/store.ts` | Invite & Feedback repository | `issueFeedbackInvite()`, `lookupFeedbackInvite(rawToken)`, `submitFeedback(input)`, `listAdminFeedback()`, `setFeedbackVisibility()` |
| `lib/email/mailer.ts` | Email transport adapter | `sendEmail()` |
| `lib/email/templates/feedback-invite.ts` | Branded email template | `renderFeedbackInviteEmail()` |

### 1.2 New Public Routes & Components (`app/` & `components/`)

| File Path | RSC / Client | Purpose |
|---|---|---|
| `app/adventures/page.tsx` | Server (`force-dynamic`) | Listing page with query-param filters (`type`, `location`, `thrill`, `price`) |
| `app/adventures/[slug]/page.tsx` | Server (`force-dynamic`) | Independent activity detail page + `generateMetadata` + JSON-LD |
| `components/activities/ActivityListing.tsx` | Server | Hero, filter bar, 3-col responsive activity grid, empty state |
| `components/activities/ActivityCard.tsx` | Server | 16:10 photo, thrill badge, type/location eyebrow, min age/weight summary, INR price |
| `components/activities/ActivityDetail.tsx` | Server | Full activity detail layout (hero, 4-tile specs, essentials, steps, safety/eligibility, options, inclusions, gallery, FAQs) |
| `components/activities/ActivityBookingForm.tsx` | `'use client'` | Independent enquiry/booking sidebar + mobile bottom bar (option, preferred date, slot, participants, contact details, live INR total) |
| `components/activities/Activities.module.css` | CSS Module | Scoped layout, cards, safety badges, sticky sidebar, responsive breakpoints |
| `app/feedback/page.tsx` | Server (`force-dynamic`) | Token verification page (`noindex, nofollow`), passes verified safe context to client form or state card |
| `components/feedback/FeedbackForm.tsx` | `'use client'` | Interactive 1–5 star selector, optional sub-ratings, comment textarea, publish consent checkbox, submit/thank-you states |
| `components/feedback/Feedback.module.css` | CSS Module | Centered editorial feedback card, star rating controls, confirmation state |

### 1.3 New Admin Routes, Components & API Handlers

| File Path | RSC / Client / API | Purpose |
|---|---|---|
| `components/admin/ActivityBuilder.tsx` | `'use client'` | Multi-step studio for creating/editing standalone activities (Basics, Specs & Safety, Steps & Options, Sessions, Media & SEO) |
| `components/admin/ActivityBuilder.module.css` | CSS Module | Builder layout matching `TrekBuilder.module.css` |
| `app/admin/feedback/page.tsx` | Server (`force-dynamic`) | `requireAdmin('admin')` protected feedback overview + moderation list |
| `components/admin/FeedbackModerationRow.tsx` | `'use client'` | Toggle public testimonial visibility & view full review details |
| `app/api/admin/activities/route.ts` | API (`POST`) | Create activity (`adminAccess('content', req)`) |
| `app/api/admin/activities/[id]/route.ts` | API (`PUT`) | Update activity (`adminAccess('content', req)`) |
| `app/api/admin/bookings/[id]/feedback-invite/route.ts` | API (`POST`) | Resend/create invite (`adminAccess('admin', req)`) |
| `app/api/feedback/route.ts` | API (`GET`, `POST`) | Verify token & submit feedback |
| `app/api/admin/feedback/route.ts` | API (`GET`) | Fetch admin feedback dashboard data (`adminAccess('admin')`) |
| `app/api/admin/feedback/[id]/route.ts` | API (`PATCH`) | Toggle `isPublic` (`adminAccess('admin', req)`) |

### 1.4 Existing Files Requiring Minimal, Targeted Updates

| Existing File | Exact Change Required |
|---|---|
| `prisma/schema.prisma` | Add `ACTIVITY` to `ProductKind`; add `completedAt` on `Booking`; add 5 additive models |
| `lib/booking-status.ts` | Add `'completed'` status + allowed transition from `'confirmed'` → `'completed'` |
| `lib/discovery.ts` | Add `'adventures'` to `DiscoveryKind` and `isDedicatedActivity()` helper |
| `lib/trip-schemas.ts` | Support `'ACTIVITY'` in `writeMetadataSchema.productKind` where needed |
| `lib/treks/store.ts` & `lib/public-catalogue.ts` | Ensure `publicInventoryOnly()` & `getPublicCatalogue()` filter `ACTIVITY` rows via `getPublishedActivities()` and map `publicPath` to `/adventures/${slug}` |
| `app/api/bookings/route.ts` | Branch on `kind?.kind === 'ACTIVITY'` to call `saveActivityEnquiry()` |
| `app/api/admin/bookings/[id]/route.ts` | Allow `status: 'completed'`, optional `customerEmail`, and trigger `issueFeedbackInvite()` |
| `app/admin/bookings/page.tsx` & `components/admin/BookingActions.tsx` | Add `completed` filter pill, `Mark Completed` action, invite delivery status badge, and resend/copy-link UI |
| `app/admin/trips/new/page.tsx` & `components/admin/CreatePackageChoice.tsx` | Add 3rd choice card: `Create Adventure` (`?kind=activity`) |
| `app/admin/trips/[id]/edit/page.tsx` & `app/admin/trips/page.tsx` | Route `ACTIVITY` trips to `ActivityBuilder` on edit and `/adventures/${slug}` on "View" |
| `app/admin/layout.tsx` & `app/admin/page.tsx` | Add `Feedback` link to admin sidebar (`role === 'admin'`); optionally show feedback KPI on dashboard |
| `components/Navbar.tsx`, `components/DiscoveryLinks.tsx`, `components/Footer.tsx` | Add `/adventures` navigation links |
| `app/sitemap.ts` | Include `/adventures` and published `/adventures/[slug]` URLs |

---

## 2. Key Component Interfaces (Strict TypeScript)

### 2.1 `ActivityBookingForm` (`components/activities/ActivityBookingForm.tsx`)
```typescript
interface ActivityBookingFormProps {
  activity: ActivityRecord
  initialOption?: string
  initialSession?: string
}
```
- **Client state**: `selectedOption`, `selectedSessionId`, `activityDate`, `people` (`1–20`), `name`, `phone`, `email`, `message`, `submitting`, `error`, `submittedBookingId`.
- **Live quote**: Computes `unitPrice * people` dynamically from selected option or session override. If `activity.content.enquiryOnly` is true, renders pre-filled WhatsApp CTA via `waLink(...)`.

### 2.2 `FeedbackForm` (`components/feedback/FeedbackForm.tsx`)
```typescript
interface FeedbackInviteContext {
  token: string
  customerFirstName: string
  tripTitle: string
  tripSlug: string
  productKind: 'TREK' | 'TOUR' | 'ACTIVITY' | 'LEGACY'
  completedDateLabel: string
}

interface FeedbackFormProps {
  context: FeedbackInviteContext
}
```
- **Accessibility**: Interactive star selector uses `<fieldset>` + `<legend>` + `role="radiogroup"` or styled radio inputs (`1` through `5`) with clear labels (`"1 star — Poor"` to `"5 stars — Excellent"`), keyboard arrow support, and `aria-live="polite"` error/success regions.

---

## 3. SEO & Structured Data Strategy

### 3.1 Adventure Pages
- **`/adventures`**: `discoveryMetadata(...)` with canonical `${brand.siteUrl}/adventures`. When any query filter is active, return `robots: { index: false, follow: true }` (matching `/treks` pattern in `04-component-spec.md`).
- **`/adventures/[slug]`**: `activityMetadata(activity)` + JSON-LD `@graph` containing `BreadcrumbList` + `TouristAttraction` (with `provider`, `location`, `offers` when priced & verified) sanitized through `safeJsonLd()`.

### 3.2 Feedback Page
- **`/feedback`**: Static `robots: { index: false, follow: false }`, excluded from `app/sitemap.ts`, and sets `Cache-Control: no-store` (`export const dynamic = 'force-dynamic'`) so personalized token states are never cached at CDN edges.
