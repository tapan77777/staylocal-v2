import { createHash, randomBytes } from 'node:crypto'
import type { Prisma, ProductKind } from '@prisma/client'

import { AdminError } from '@/lib/admin-errors'
import { brand } from '@/lib/config'
import { prisma } from '@/lib/prisma'
import { deleteCloudinaryAssets, isAllowedCloudinaryUrl } from './cloudinary'
import { sendFeedbackInviteEmail } from './email'
import { feedbackSystemEnabled } from './flags'
import type { AttachKeepsakesInput, SubmitFeedbackInput } from './schema'
import {
  buildCustomerFeedbackWhatsAppMessage,
  buildCustomerFeedbackWhatsAppUrl,
} from './whatsapp'

const INVITE_TTL_DAYS = 30

export function hashFeedbackToken(rawToken: string): string {
  return createHash('sha256').update(rawToken).digest('hex')
}

export function generateFeedbackToken(): string {
  return randomBytes(24).toString('base64url')
}

function firstNameOf(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] || 'Traveller'
}

function productLabelOf(kind: ProductKind | null): string {
  if (kind === 'TREK') return 'Completed Trek'
  if (kind === 'ACTIVITY') return 'Completed Adventure'
  return 'Completed Tour'
}

export async function createOrRefreshFeedbackInvite(
  bookingId: number,
  options?: {
    emailOverride?: string
    siteOrigin?: string
    deliveryMode?: 'auto' | 'whatsapp'
  },
) {
  const deliveryMode = options?.deliveryMode ?? 'auto'
  const result = await prisma.$transaction(
    async (tx: Prisma.TransactionClient) => {
      const booking = await tx.booking.findUnique({
        where: { id: bookingId },
        include: {
          feedbackInvite: true,
          feedback: { select: { id: true, shareId: true } },
        },
      })
      if (!booking) throw new AdminError('Booking not found.', 404)
      if (booking.status === 'cancelled') {
        throw new AdminError('Cancelled bookings cannot be marked completed.', 409)
      }
      if (booking.feedback) {
        throw new AdminError('Customer feedback has already been submitted for this booking.', 409)
      }

      const resolvedEmail = (options?.emailOverride ?? booking.email).trim()
      const hasValidEmail = Boolean(
        resolvedEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(resolvedEmail),
      )

      if (deliveryMode === 'auto' && !hasValidEmail) {
        throw new AdminError(
          'Customer email is required before sending a feedback link.',
          400,
        )
      }
      if (deliveryMode === 'whatsapp' && !(booking.phone ?? '').trim() && !hasValidEmail) {
        throw new AdminError(
          'Customer phone number or email is required to create a feedback link.',
          400,
        )
      }

      const trip = await tx.trip.findUnique({
        where: { slug: booking.tripSlug },
        include: { classification: true },
      })

      const productKind: ProductKind = trip?.classification?.kind ?? 'TOUR'
      const tripTitle = trip?.title || booking.tripSlug
      const tripLocation = trip?.location || ''

      const updatedBooking = await tx.booking.update({
        where: { id: booking.id },
        data: {
          status: 'completed',
          ...(hasValidEmail ? { email: resolvedEmail } : {}),
        },
      })

      const rawToken = generateFeedbackToken()
      const tokenHash = hashFeedbackToken(rawToken)
      const expiresAt = new Date(Date.now() + INVITE_TTL_DAYS * 24 * 60 * 60 * 1000)

      const invite = await tx.feedbackInvite.upsert({
        where: { bookingId: booking.id },
        create: {
          bookingId: booking.id,
          tripId: trip?.id ?? null,
          productKind,
          tripTitle,
          tripLocation,
          customerName: booking.name,
          customerEmail: hasValidEmail ? resolvedEmail : '',
          tokenHash,
          expiresAt,
          emailStatus: deliveryMode === 'whatsapp' ? 'whatsapp_manual' : 'pending',
          emailError: '',
        },
        update: {
          tripId: trip?.id ?? null,
          productKind,
          tripTitle,
          tripLocation,
          customerName: booking.name,
          customerEmail: hasValidEmail ? resolvedEmail : '',
          tokenHash,
          expiresAt,
          usedAt: null,
          emailStatus: deliveryMode === 'whatsapp' ? 'whatsapp_manual' : 'pending',
          emailError: '',
        },
      })

      return {
        booking: updatedBooking,
        inviteId: invite.id,
        rawToken,
        customerName: booking.name,
        customerPhone: booking.phone ?? '',
        customerEmail: hasValidEmail ? resolvedEmail : '',
        tripTitle,
        tripLocation,
      }
    },
    { isolationLevel: 'Serializable' },
  )

  const baseUrl = (options?.siteOrigin || brand.siteUrl).replace(/\/$/, '')
  const feedbackUrl = `${baseUrl}/feedback?token=${encodeURIComponent(result.rawToken)}`
  const whatsappMessage = buildCustomerFeedbackWhatsAppMessage({
    customerName: result.customerName,
    tripTitle: result.tripTitle,
    feedbackUrl,
  })
  const whatsappUrl = buildCustomerFeedbackWhatsAppUrl({
    phone: result.customerPhone,
    customerName: result.customerName,
    tripTitle: result.tripTitle,
    feedbackUrl,
  })

  if (deliveryMode === 'whatsapp') {
    return {
      booking: result.booking,
      feedbackUrl,
      whatsappUrl,
      whatsappMessage,
      emailSent: false,
      emailStatus: 'whatsapp_manual' as const,
      emailReason: 'Ready to send manually to customer on WhatsApp.',
    }
  }

  const dispatch = await sendFeedbackInviteEmail({
    to: result.customerEmail,
    customerName: result.customerName,
    tripTitle: result.tripTitle,
    tripLocation: result.tripLocation,
    feedbackUrl,
  })

  await prisma.feedbackInvite.update({
    where: { id: result.inviteId },
    data: {
      emailStatus: dispatch.status,
      emailSentAt: dispatch.sent ? new Date() : null,
      emailError: dispatch.reason?.slice(0, 500) ?? '',
    },
  })

  return {
    booking: result.booking,
    feedbackUrl,
    whatsappUrl,
    whatsappMessage,
    emailSent: dispatch.sent,
    emailStatus: dispatch.status,
    emailReason: dispatch.reason,
  }
}

export type ResolvedInviteResult =
  | { state: 'invalid' }
  | {
      state: 'used'
      customerFirstName: string
      tripTitle: string
      shareId: string | null
    }
  | {
      state: 'expired'
      customerFirstName: string
      tripTitle: string
    }
  | {
      state: 'valid'
      invite: {
        id: string
        productKind: 'ADVENTURE' | 'TREK' | 'TOUR'
        productLabel: string
        tripTitle: string
        location: string
        customerFirstName: string
        completedDateLabel: string
      }
    }

export async function resolveInviteByToken(rawToken: string): Promise<ResolvedInviteResult> {
  const token = rawToken.trim()
  if (token.length < 16 || token.length > 128) {
    return { state: 'invalid' }
  }

  const invite = await prisma.feedbackInvite.findUnique({
    where: { tokenHash: hashFeedbackToken(token) },
    include: {
      feedback: { select: { shareId: true } },
    },
  })

  if (!invite) return { state: 'invalid' }

  const customerFirstName = firstNameOf(invite.customerName)
  if (invite.usedAt) {
    return {
      state: 'used',
      customerFirstName,
      tripTitle: invite.tripTitle,
      shareId: invite.feedback?.shareId ?? null,
    }
  }

  if (invite.expiresAt.getTime() < Date.now()) {
    return {
      state: 'expired',
      customerFirstName,
      tripTitle: invite.tripTitle,
    }
  }

  const uiKind: 'ADVENTURE' | 'TREK' | 'TOUR' =
    invite.productKind === 'ACTIVITY'
      ? 'ADVENTURE'
      : invite.productKind === 'TREK'
        ? 'TREK'
        : 'TOUR'

  return {
    state: 'valid',
    invite: {
      id: invite.id,
      productKind: uiKind,
      productLabel: productLabelOf(invite.productKind),
      tripTitle: invite.tripTitle,
      location: invite.tripLocation || 'India',
      customerFirstName,
      completedDateLabel: `Completed ${invite.createdAt.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })}`,
    },
  }
}

const KEEPSAKE_WINDOW_MS = 24 * 60 * 60 * 1000

export async function resolveUploadTargetByToken(rawToken: string): Promise<
  | { allowed: false; status: 401 | 409 | 410; message: string }
  | { allowed: true; inviteId: string }
> {
  const token = rawToken.trim()
  if (token.length < 16 || token.length > 128) {
    return { allowed: false, status: 401, message: 'Valid feedback link is required to upload keepsake photos.' }
  }
  const invite = await prisma.feedbackInvite.findUnique({
    where: { tokenHash: hashFeedbackToken(token) },
    include: { feedback: { select: { id: true, photos: { select: { id: true } } } } },
  })
  if (!invite) {
    return { allowed: false, status: 401, message: 'Valid feedback link is required to upload keepsake photos.' }
  }
  if (invite.expiresAt.getTime() < Date.now()) {
    return { allowed: false, status: 410, message: 'This feedback link has expired.' }
  }
  if (invite.usedAt) {
    const expiredWindow = Date.now() - invite.usedAt.getTime() > KEEPSAKE_WINDOW_MS
    const existingCount = invite.feedback?.photos.length ?? 0
    if (expiredWindow || !invite.feedback || existingCount >= 4) {
      return { allowed: false, status: 409, message: 'Keepsake upload limit reached or link session closed.' }
    }
  }
  return { allowed: true, inviteId: invite.id }
}

export async function attachKeepsakesByToken(input: AttachKeepsakesInput) {
  for (const photo of input.photos) {
    if (!isAllowedCloudinaryUrl(photo.cloudinaryUrl)) {
      throw new AdminError('Invalid uploaded photo URL.', 400)
    }
  }

  const tokenHash = hashFeedbackToken(input.token)
  const now = Date.now()

  const updated = await prisma.$transaction(
    async (tx: Prisma.TransactionClient) => {
      const invite = await tx.feedbackInvite.findUnique({
        where: { tokenHash },
        include: { feedback: { include: { photos: { orderBy: { sortOrder: 'asc' } } } } },
      })
      if (!invite || !invite.feedback) {
        throw new AdminError('Please submit your feedback before adding keepsake photos.', 404)
      }
      if (invite.expiresAt.getTime() < now) {
        throw new AdminError('This feedback link has expired.', 410)
      }
      if (invite.usedAt && now - invite.usedAt.getTime() > KEEPSAKE_WINDOW_MS) {
        throw new AdminError('The keepsake studio session for this link has closed.', 409)
      }

      const existingCount = invite.feedback.photos.length
      if (existingCount + input.photos.length > 4) {
        throw new AdminError('You can attach up to 4 keepsake photos per feedback link.', 409)
      }

      return tx.tripFeedback.update({
        where: { id: invite.feedback.id },
        data: {
          consentFeaturePhotos: input.consentFeaturePhotos || invite.feedback.consentFeaturePhotos,
          photos: {
            create: input.photos.map((photo, idx) => ({
              cloudinaryUrl: photo.cloudinaryUrl,
              cloudinaryPublicId: photo.cloudinaryPublicId,
              templateKey: photo.templateKey,
              tagline: photo.tagline,
              sortOrder: existingCount + idx,
              showcased: false,
            })),
          },
        },
        include: { photos: { orderBy: { sortOrder: 'asc' } } },
      })
    },
    { isolationLevel: 'Serializable' },
  )

  return {
    id: updated.id,
    shareId: updated.shareId,
    shareUrl: `${brand.siteUrl.replace(/\/$/, '')}/share/${updated.shareId}`,
    photos: updated.photos,
  }
}

export async function submitFeedbackByToken(input: SubmitFeedbackInput) {
  for (const photo of input.photos) {
    if (!isAllowedCloudinaryUrl(photo.cloudinaryUrl)) {
      throw new AdminError('Invalid uploaded photo URL.', 400)
    }
  }

  const tokenHash = hashFeedbackToken(input.token)
  const now = new Date()

  const created = await prisma.$transaction(
    async (tx: Prisma.TransactionClient) => {
      const invite = await tx.feedbackInvite.findUnique({
        where: { tokenHash },
      })
      if (!invite) throw new AdminError('This feedback link is invalid.', 404)
      if (invite.usedAt) {
        throw new AdminError('Feedback has already been submitted with this link.', 409)
      }
      if (invite.expiresAt.getTime() < now.getTime()) {
        throw new AdminError('This feedback link has expired.', 410)
      }

      const claimed = await tx.feedbackInvite.updateMany({
        where: { id: invite.id, usedAt: null },
        data: { usedAt: now },
      })
      if (claimed.count !== 1) {
        throw new AdminError('Feedback has already been submitted with this link.', 409)
      }

      return tx.tripFeedback.create({
        data: {
          inviteId: invite.id,
          bookingId: invite.bookingId,
          tripId: invite.tripId,
          productKind: invite.productKind,
          customerFirstName: firstNameOf(invite.customerName),
          overallRating: input.overallRating,
          guideRating: input.guideRating,
          safetyRating: input.safetyRating,
          pacingRating: input.pacingRating,
          communication: input.communication,
          highlight: input.highlight,
          comment: input.comment,
          recommend: input.recommend,
          consentPublishReview: input.consentPublishReview,
          consentFeaturePhotos: input.consentFeaturePhotos,
          status: 'active',
          photos: {
            create: input.photos.map((photo, index) => ({
              cloudinaryUrl: photo.cloudinaryUrl,
              cloudinaryPublicId: photo.cloudinaryPublicId,
              templateKey: photo.templateKey,
              tagline: photo.tagline,
              sortOrder: index,
              showcased: false,
            })),
          },
        },
        include: { photos: { orderBy: { sortOrder: 'asc' } } },
      })
    },
    { isolationLevel: 'Serializable' },
  )

  return {
    id: created.id,
    shareId: created.shareId,
    shareUrl: `${brand.siteUrl.replace(/\/$/, '')}/share/${created.shareId}`,
    photos: created.photos,
  }
}

export async function getPublicShareCard(shareId: string) {
  if (!feedbackSystemEnabled()) return null
  const cleanId = shareId.trim()
  if (!cleanId || cleanId.length > 64) return null

  const feedback = await prisma.tripFeedback.findUnique({
    where: { shareId: cleanId },
    include: {
      invite: { select: { tripTitle: true, tripLocation: true } },
      trip: { select: { slug: true, title: true, location: true } },
      photos: { orderBy: { sortOrder: 'asc' } },
    },
  })

  if (!feedback || feedback.status !== 'active') return null

  const tripSlug = feedback.trip?.slug ?? null
  const targetPath =
    tripSlug && feedback.productKind === 'TREK'
      ? `/treks/${tripSlug}`
      : tripSlug && feedback.productKind === 'ACTIVITY'
        ? `/adventures/${tripSlug}`
        : tripSlug
          ? `/trip/${tripSlug}`
          : '/'

  return {
    shareId: feedback.shareId,
    customerFirstName: feedback.customerFirstName,
    overallRating: feedback.overallRating,
    highlight: feedback.highlight,
    comment: feedback.consentPublishReview ? feedback.comment : '',
    tripTitle: feedback.trip?.title || feedback.invite.tripTitle,
    tripLocation: feedback.trip?.location || feedback.invite.tripLocation,
    targetPath,
    photos: feedback.photos,
    createdAt: feedback.createdAt,
  }
}

export async function getShowcasedFeedbackForTrip(tripId: number) {
  if (!feedbackSystemEnabled()) {
    return { reviews: [], showcasedPhotos: [] }
  }

  const rows = await prisma.tripFeedback.findMany({
    where: {
      tripId,
      status: 'active',
      OR: [
        { consentPublishReview: true },
        { consentFeaturePhotos: true, photos: { some: { showcased: true } } },
      ],
    },
    include: {
      photos: {
        where: { showcased: true },
        orderBy: { sortOrder: 'asc' },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: 24,
  })

  const reviews = rows
    .filter(r => r.consentPublishReview)
    .map(r => ({
      id: r.id,
      customerFirstName: r.customerFirstName,
      overallRating: r.overallRating,
      highlight: r.highlight,
      comment: r.comment,
      recommend: r.recommend,
      createdAt: r.createdAt,
    }))

  const showcasedPhotos = rows.flatMap(r =>
    r.consentFeaturePhotos
      ? r.photos.map(p => ({
          id: p.id,
          url: p.cloudinaryUrl,
          tagline: p.tagline,
          customerFirstName: r.customerFirstName,
        }))
      : [],
  )

  return { reviews, showcasedPhotos }
}

export async function listAdminFeedbacks() {
  return prisma.tripFeedback.findMany({
    include: {
      invite: { select: { tripTitle: true, tripLocation: true, customerEmail: true } },
      trip: { select: { slug: true, title: true } },
      photos: { orderBy: { sortOrder: 'asc' } },
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
  })
}

export async function updateAdminFeedback(
  feedbackId: string,
  patch: { status?: 'active' | 'hidden'; photoId?: string; showcased?: boolean },
) {
  return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const existing = await tx.tripFeedback.findUnique({
      where: { id: feedbackId },
      include: { photos: true },
    })
    if (!existing) throw new AdminError('Feedback record not found.', 404)

    if (patch.status !== undefined) {
      await tx.tripFeedback.update({
        where: { id: feedbackId },
        data: { status: patch.status },
      })
    }

    if (patch.photoId !== undefined && patch.showcased !== undefined) {
      const targetPhoto = existing.photos.find(p => p.id === patch.photoId)
      if (!targetPhoto) throw new AdminError('Photo not found on this feedback.', 404)
      if (patch.showcased && !existing.consentFeaturePhotos) {
        throw new AdminError(
          'This traveller did not opt in to showcasing their photos on StayLocal pages.',
          409,
        )
      }
      await tx.feedbackPhoto.update({
        where: { id: targetPhoto.id },
        data: { showcased: patch.showcased },
      })
    }

    return tx.tripFeedback.findUniqueOrThrow({
      where: { id: feedbackId },
      include: {
        invite: { select: { tripTitle: true, tripLocation: true, customerEmail: true } },
        trip: { select: { slug: true, title: true } },
        photos: { orderBy: { sortOrder: 'asc' } },
      },
    })
  })
}

export async function deleteAdminFeedback(feedbackId: string): Promise<{ deletedId: string }> {
  const publicIds = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const existing = await tx.tripFeedback.findUnique({
      where: { id: feedbackId },
      include: { photos: { select: { cloudinaryPublicId: true } } },
    })
    if (!existing) throw new AdminError('Feedback record not found.', 404)

    await tx.feedbackPhoto.deleteMany({ where: { feedbackId } })
    await tx.tripFeedback.delete({ where: { id: feedbackId } })
    return existing.photos.map(p => p.cloudinaryPublicId)
  })

  await deleteCloudinaryAssets(publicIds).catch(() => {})
  return { deletedId: feedbackId }
}
