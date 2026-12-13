-- Additive sidecar tables for standalone Adventure Activities.
-- Apply only after verifying the target database identity.

ALTER TYPE "ProductKind" ADD VALUE IF NOT EXISTS 'ACTIVITY';

BEGIN;

CREATE TABLE IF NOT EXISTS "ActivityContent" (
    "tripId" INTEGER NOT NULL,
    "packageId" INTEGER NOT NULL,
    "config" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ActivityContent_pkey" PRIMARY KEY ("tripId")
);

CREATE TABLE IF NOT EXISTS "ActivitySession" (
    "id" TEXT NOT NULL,
    "tripId" INTEGER NOT NULL,
    "key" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "startTime" TEXT NOT NULL DEFAULT '',
    "endTime" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "priceAdult" INTEGER,
    "maxGuests" INTEGER,
    "notes" TEXT NOT NULL DEFAULT '',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ActivitySession_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "ActivityEnquiry" (
    "bookingId" INTEGER NOT NULL,
    "tripId" INTEGER NOT NULL,
    "sessionId" TEXT,
    "sessionLabel" TEXT NOT NULL DEFAULT '',
    "activityDate" TEXT NOT NULL DEFAULT '',
    "priceAdult" INTEGER NOT NULL,

    CONSTRAINT "ActivityEnquiry_pkey" PRIMARY KEY ("bookingId")
);

CREATE UNIQUE INDEX IF NOT EXISTS "ActivityContent_packageId_key" ON "ActivityContent"("packageId");
CREATE INDEX IF NOT EXISTS "ActivitySession_tripId_status_idx" ON "ActivitySession"("tripId", "status");
CREATE UNIQUE INDEX IF NOT EXISTS "ActivitySession_tripId_key_key" ON "ActivitySession"("tripId", "key");
CREATE INDEX IF NOT EXISTS "ActivityEnquiry_tripId_idx" ON "ActivityEnquiry"("tripId");

ALTER TABLE "ActivityContent" ADD CONSTRAINT "ActivityContent_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "Trip"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ActivityContent" ADD CONSTRAINT "ActivityContent_packageId_fkey" FOREIGN KEY ("packageId") REFERENCES "TripPackage"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ActivitySession" ADD CONSTRAINT "ActivitySession_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "Trip"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ActivityEnquiry" ADD CONSTRAINT "ActivityEnquiry_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ActivityEnquiry" ADD CONSTRAINT "ActivityEnquiry_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "Trip"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ActivityEnquiry" ADD CONSTRAINT "ActivityEnquiry_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "ActivitySession"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "ActivitySession" ADD CONSTRAINT "ActivitySession_status_check" CHECK ("status" IN ('ACTIVE', 'PAUSED', 'ARCHIVED'));
ALTER TABLE "ActivitySession" ADD CONSTRAINT "ActivitySession_price_check" CHECK ("priceAdult" IS NULL OR "priceAdult" > 0);
ALTER TABLE "ActivitySession" ADD CONSTRAINT "ActivitySession_guests_check" CHECK ("maxGuests" IS NULL OR "maxGuests" BETWEEN 1 AND 100);
ALTER TABLE "ActivityEnquiry" ADD CONSTRAINT "ActivityEnquiry_price_check" CHECK ("priceAdult" > 0);

COMMIT;
