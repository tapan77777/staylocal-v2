import type { Prisma } from '@prisma/client'
import { z } from 'zod'

import { prisma } from '@/lib/prisma'
import { AdminError } from '@/lib/admin-errors'
import { calculatePackageTotal } from '@/lib/pricing'
import { todayInIndia } from '@/lib/treks/schema'
import {
  activityOptionPackageSlug,
  confirmedActivityOptionPrice,
  decodeActivityConfig,
  sessionIsBookable,
} from './schema'

const activitySelectionSchema = z.strictObject({
  activityDate: z.iso.date(),
  sessionId: z.string().trim().min(1).max(80).optional(),
})

export async function saveActivityEnquiry(
  tripId: number,
  data: {
    name: string
    phone: string
    email: string
    tripSlug: string
    people: number
    month: string
    message: string
    packageId: number | null
  },
  selectionInput: unknown,
) {
  const parsedSelection = activitySelectionSchema.safeParse(selectionInput)
  if (!parsedSelection.success) {
    throw new AdminError('Select a valid date for this activity.', 400)
  }
  const { activityDate, sessionId } = parsedSelection.data
  if (activityDate < todayInIndia()) {
    throw new AdminError('Choose today or a future date for this activity.', 400)
  }

  return prisma.$transaction(
    async (tx: Prisma.TransactionClient) => {
      const row = await tx.activityContent.findUnique({
        where: { tripId },
        include: { trip: true, package: true },
      })
      if (!row || row.trip.status !== 'published' || row.package.status !== 'published') {
        throw new AdminError('This adventure activity is not available for booking.', 400)
      }

      const content = decodeActivityConfig(row.config).content
      if (content.previewOnly) {
        throw new AdminError('This activity is not available.', 404)
      }
      if (content.enquiryOnly) {
        throw new AdminError('Please enquire on WhatsApp for slot availability & pricing.', 409)
      }

      if (!content.pricingOptions.length && data.packageId !== null && data.packageId !== row.packageId) {
        throw new AdminError('Selected package does not belong to this activity.', 400)
      }

      const pkg =
        content.pricingOptions.length && data.packageId !== null
          ? await tx.tripPackage.findUnique({ where: { id: data.packageId } })
          : row.package

      const option = content.pricingOptions.find(o => pkg?.slug === activityOptionPackageSlug(o.key))
      if (
        content.pricingOptions.length &&
        (!pkg ||
          pkg.tripId !== tripId ||
          pkg.status !== 'published' ||
          !option ||
          confirmedActivityOptionPrice(option, content.enquiryOnly) === null ||
          pkg.priceOnRequest ||
          pkg.priceAdult !== option.sellingPrice)
      ) {
        throw new AdminError('Choose a verified activity option or enquire on WhatsApp.', 400)
      }

      const session = sessionId ? await tx.activitySession.findUnique({ where: { id: sessionId } }) : null
      if (sessionId && (!session || session.tripId !== tripId)) {
        throw new AdminError('Selected time slot does not belong to this activity.', 400)
      }
      if (session && !sessionIsBookable({ ...session, status: session.status as 'ACTIVE' | 'PAUSED' | 'ARCHIVED' })) {
        throw new AdminError('This time slot is not open for booking. Please select another slot.', 409)
      }
      if (session?.maxGuests && data.people > session.maxGuests) {
        throw new AdminError(`Group size exceeds the slot limit of ${session.maxGuests} participants.`, 400)
      }

      const priceAdult = option ? pkg!.priceAdult : session?.priceAdult ?? row.package.priceAdult
      if (!Number.isInteger(priceAdult) || priceAdult <= 0) {
        throw new AdminError('Activity pricing needs operator confirmation.', 503)
      }
      const estimatedPrice = calculatePackageTotal(priceAdult, data.people)

      const recent = await tx.booking.findFirst({
        where: {
          phone: data.phone,
          tripSlug: data.tripSlug,
          createdAt: { gte: new Date(Date.now() - 120_000) },
        },
        include: { activityEnquiry: true },
      })
      if (recent) {
        if (
          recent.packageId !== (pkg!.id ?? row.packageId) ||
          recent.activityEnquiry?.sessionId !== (session?.id ?? null) ||
          recent.activityEnquiry?.activityDate !== activityDate ||
          recent.people !== data.people ||
          recent.estimatedPrice !== estimatedPrice
        ) {
          throw new AdminError(
            'Your recent booking request has different selections. Please wait two minutes before resending.',
            409,
          )
        }
        return {
          success: true,
          duplicate: true,
          id: recent.id,
          packageId: recent.packageId,
          packageLabel: recent.packageLabel,
          estimatedPrice: recent.estimatedPrice,
        }
      }

      const targetPackageId = pkg!.id ?? row.packageId
      const booking = await tx.booking.create({
        data: {
          ...data,
          month: data.month || activityDate,
          packageId: targetPackageId,
          packageLabel: pkg!.label,
          estimatedPrice,
        },
      })

      await tx.activityEnquiry.create({
        data: {
          bookingId: booking.id,
          tripId,
          sessionId: session?.id ?? null,
          sessionLabel: session ? session.label : 'Flexible time slot',
          activityDate,
          priceAdult,
        },
      })

      return {
        success: true,
        id: booking.id,
        packageId: targetPackageId,
        packageLabel: pkg!.label,
        estimatedPrice,
      }
    },
    { isolationLevel: 'Serializable' },
  )
}
