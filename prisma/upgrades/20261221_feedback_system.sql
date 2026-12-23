-- Additive tables for Post-Completion Feedback & Branded Keepsake UGC.
-- Apply only after verifying the target database identity.

BEGIN;

CREATE TABLE IF NOT EXISTS "FeedbackInvite" (
    "id" TEXT NOT NULL,
    "bookingId" INTEGER NOT NULL,
    "tripId" INTEGER,
    "productKind" "ProductKind",
    "tripTitle" TEXT NOT NULL,
    "tripLocation" TEXT NOT NULL DEFAULT '',
    "customerName" TEXT NOT NULL,
    "customerEmail" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "emailStatus" TEXT NOT NULL DEFAULT 'pending',
    "emailSentAt" TIMESTAMP(3),
    "emailError" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FeedbackInvite_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "TripFeedback" (
    "id" TEXT NOT NULL,
    "shareId" TEXT NOT NULL,
    "inviteId" TEXT NOT NULL,
    "bookingId" INTEGER NOT NULL,
    "tripId" INTEGER,
    "productKind" "ProductKind",
    "customerFirstName" TEXT NOT NULL,
    "overallRating" INTEGER NOT NULL,
    "guideRating" INTEGER NOT NULL,
    "safetyRating" INTEGER NOT NULL,
    "pacingRating" INTEGER NOT NULL,
    "communication" TEXT NOT NULL,
    "highlight" TEXT NOT NULL DEFAULT '',
    "comment" TEXT NOT NULL,
    "recommend" TEXT NOT NULL,
    "consentPublishReview" BOOLEAN NOT NULL DEFAULT false,
    "consentFeaturePhotos" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'active',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TripFeedback_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "FeedbackPhoto" (
    "id" TEXT NOT NULL,
    "feedbackId" TEXT NOT NULL,
    "cloudinaryUrl" TEXT NOT NULL,
    "cloudinaryPublicId" TEXT NOT NULL,
    "templateKey" TEXT NOT NULL,
    "tagline" TEXT NOT NULL DEFAULT '',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "showcased" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FeedbackPhoto_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "FeedbackInvite_bookingId_key" ON "FeedbackInvite"("bookingId");
CREATE UNIQUE INDEX IF NOT EXISTS "FeedbackInvite_tokenHash_key" ON "FeedbackInvite"("tokenHash");
CREATE INDEX IF NOT EXISTS "FeedbackInvite_tripId_idx" ON "FeedbackInvite"("tripId");

CREATE UNIQUE INDEX IF NOT EXISTS "TripFeedback_shareId_key" ON "TripFeedback"("shareId");
CREATE UNIQUE INDEX IF NOT EXISTS "TripFeedback_inviteId_key" ON "TripFeedback"("inviteId");
CREATE UNIQUE INDEX IF NOT EXISTS "TripFeedback_bookingId_key" ON "TripFeedback"("bookingId");
CREATE INDEX IF NOT EXISTS "TripFeedback_tripId_status_idx" ON "TripFeedback"("tripId", "status");
CREATE INDEX IF NOT EXISTS "TripFeedback_createdAt_idx" ON "TripFeedback"("createdAt");

CREATE INDEX IF NOT EXISTS "FeedbackPhoto_feedbackId_sortOrder_idx" ON "FeedbackPhoto"("feedbackId", "sortOrder");
CREATE INDEX IF NOT EXISTS "FeedbackPhoto_showcased_idx" ON "FeedbackPhoto"("showcased");

ALTER TABLE "FeedbackInvite" ADD CONSTRAINT "FeedbackInvite_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "FeedbackInvite" ADD CONSTRAINT "FeedbackInvite_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "Trip"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "TripFeedback" ADD CONSTRAINT "TripFeedback_inviteId_fkey" FOREIGN KEY ("inviteId") REFERENCES "FeedbackInvite"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TripFeedback" ADD CONSTRAINT "TripFeedback_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TripFeedback" ADD CONSTRAINT "TripFeedback_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "Trip"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "FeedbackPhoto" ADD CONSTRAINT "FeedbackPhoto_feedbackId_fkey" FOREIGN KEY ("feedbackId") REFERENCES "TripFeedback"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "TripFeedback" ADD CONSTRAINT "TripFeedback_overall_check" CHECK ("overallRating" BETWEEN 1 AND 5);
ALTER TABLE "TripFeedback" ADD CONSTRAINT "TripFeedback_guide_check" CHECK ("guideRating" BETWEEN 1 AND 5);
ALTER TABLE "TripFeedback" ADD CONSTRAINT "TripFeedback_safety_check" CHECK ("safetyRating" BETWEEN 1 AND 5);
ALTER TABLE "TripFeedback" ADD CONSTRAINT "TripFeedback_pacing_check" CHECK ("pacingRating" BETWEEN 1 AND 5);
ALTER TABLE "TripFeedback" ADD CONSTRAINT "TripFeedback_status_check" CHECK ("status" IN ('active', 'hidden'));

COMMIT;
