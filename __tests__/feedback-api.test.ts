import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

const mocks = vi.hoisted(() => ({
  access: vi.fn(),
  transaction: vi.fn(),
  bookingFind: vi.fn(),
  bookingUpdate: vi.fn(),
  bookingDelete: vi.fn(),
  trekEnquiryDeleteMany: vi.fn(),
  activityEnquiryDeleteMany: vi.fn(),
  tripFind: vi.fn(),
  inviteFind: vi.fn(),
  inviteUpsert: vi.fn(),
  inviteUpdate: vi.fn(),
  inviteUpdateMany: vi.fn(),
  inviteDeleteMany: vi.fn(),
  feedbackCreate: vi.fn(),
  feedbackFind: vi.fn(),
  feedbackFindOrThrow: vi.fn(),
  feedbackUpdate: vi.fn(),
  feedbackDelete: vi.fn(),
  feedbackDeleteMany: vi.fn(),
  photoUpdate: vi.fn(),
  photoDeleteMany: vi.fn(),
}))

vi.mock('@/lib/admin-access', () => ({ adminAccess: mocks.access }))
vi.mock('@/lib/prisma', () => ({
  prisma: {
    $transaction: mocks.transaction,
    feedbackInvite: {
      findUnique: mocks.inviteFind,
      update: mocks.inviteUpdate,
    },
  },
}))

import { DELETE as deleteBooking } from '@/app/api/admin/bookings/[id]/route'
import { POST as completeBooking } from '@/app/api/admin/bookings/[id]/complete/route'
import { POST as attachKeepsakes } from '@/app/api/feedback/keepsakes/route'
import { POST as submitFeedback } from '@/app/api/feedback/submit/route'
import { DELETE as deleteFeedback, PATCH as patchFeedback } from '@/app/api/admin/feedback/[id]/route'
import { resolveCloudinaryConfig, isAllowedCloudinaryUrl } from '@/lib/feedback/cloudinary'
import { sendFeedbackInviteEmail } from '@/lib/feedback/email'
import { hashFeedbackToken, resolveUploadTargetByToken } from '@/lib/feedback/store'
import { buildCustomerFeedbackWhatsAppUrl, formatWhatsAppDigits } from '@/lib/feedback/whatsapp'

function jsonReq(url: string, body: unknown, method = 'POST') {
  return new NextRequest(url, {
    method,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
}

describe('Feedback & UGC backend wiring', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.stubEnv('FEEDBACK_SYSTEM_ENABLED', '1')
    mocks.access.mockResolvedValue({ ok: true, session: { user: { role: 'admin' } } })
    mocks.transaction.mockImplementation(async cb =>
      cb({
        booking: {
          findUnique: mocks.bookingFind,
          update: mocks.bookingUpdate,
          delete: mocks.bookingDelete,
        },
        trekEnquiry: { deleteMany: mocks.trekEnquiryDeleteMany },
        activityEnquiry: { deleteMany: mocks.activityEnquiryDeleteMany },
        trip: { findUnique: mocks.tripFind },
        feedbackInvite: {
          findUnique: mocks.inviteFind,
          upsert: mocks.inviteUpsert,
          updateMany: mocks.inviteUpdateMany,
          deleteMany: mocks.inviteDeleteMany,
        },
        tripFeedback: {
          create: mocks.feedbackCreate,
          findUnique: mocks.feedbackFind,
          findUniqueOrThrow: mocks.feedbackFindOrThrow,
          update: mocks.feedbackUpdate,
          delete: mocks.feedbackDelete,
          deleteMany: mocks.feedbackDeleteMany,
        },
        feedbackPhoto: {
          update: mocks.photoUpdate,
          deleteMany: mocks.photoDeleteMany,
        },
      }),
    )
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it('requires FEEDBACK_SYSTEM_ENABLED=1 and admin auth to complete a booking', async () => {
    vi.stubEnv('FEEDBACK_SYSTEM_ENABLED', '')
    const disabledRes = await completeBooking(
      jsonReq('https://staylocal.in/api/admin/bookings/5/complete', {}),
      { params: Promise.resolve({ id: '5' }) },
    )
    expect(disabledRes.status).toBe(503)

    vi.stubEnv('FEEDBACK_SYSTEM_ENABLED', '1')
    mocks.access.mockResolvedValue({
      ok: false,
      response: Response.json({ error: 'Unauthorized' }, { status: 401 }),
    })
    const unauthRes = await completeBooking(
      jsonReq('https://staylocal.in/api/admin/bookings/5/complete', {}),
      { params: Promise.resolve({ id: '5' }) },
    )
    expect(unauthRes.status).toBe(401)
  })

  it('rejects completing a legacy booking without email, and dispatches invite cleanly once email is supplied', async () => {
    mocks.bookingFind.mockResolvedValue({
      id: 9,
      name: 'Aarav Sharma',
      email: '',
      tripSlug: 'river-rafting',
      status: 'confirmed',
      feedbackInvite: null,
      feedback: null,
    })

    const missingEmailRes = await completeBooking(
      jsonReq('https://staylocal.in/api/admin/bookings/9/complete', {}),
      { params: Promise.resolve({ id: '9' }) },
    )
    expect(missingEmailRes.status).toBe(400)

    mocks.tripFind.mockResolvedValue({
      id: 4,
      title: 'White Water Rafting',
      location: 'Rishikesh',
      classification: { kind: 'ACTIVITY' },
    })
    mocks.bookingUpdate.mockResolvedValue({ id: 9, status: 'completed', email: 'aarav@example.com' })
    mocks.inviteUpsert.mockResolvedValue({ id: 'inv-1' })
    mocks.inviteUpdate.mockResolvedValue({ id: 'inv-1' })

    const okRes = await completeBooking(
      jsonReq('https://staylocal.in/api/admin/bookings/9/complete', {
        email: 'aarav@example.com',
      }),
      { params: Promise.resolve({ id: '9' }) },
    )
    expect(okRes.status).toBe(200)
    const body = await okRes.json()
    expect(body.feedbackUrl).toContain('/feedback?token=')
    expect(body.emailStatus).toBe('skipped')
  })

  it('calls Cloudflare Email Sending REST API when configured', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, result: { id: 'msg-1' } }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const result = await sendFeedbackInviteEmail(
      {
        to: 'priya@example.com',
        customerName: 'Priya Verma',
        tripTitle: 'Kedarkantha Trek',
        tripLocation: 'Sankri',
        feedbackUrl: 'https://staylocal.in/feedback?token=abc',
      },
      {
        CLOUDFLARE_ACCOUNT_ID: 'acc_123',
        CLOUDFLARE_API_TOKEN: 'cf_tok_123',
        FEEDBACK_EMAIL_FROM: 'feedback@staylocal.in',
      },
    )

    expect(result.sent).toBe(true)
    expect(result.status).toBe('sent')
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.cloudflare.com/client/v4/accounts/acc_123/email/sending/send',
      expect.objectContaining({ method: 'POST' }),
    )
  })

  it('parses Cloudinary credentials and validates Cloudinary URLs', () => {
    const cfg = resolveCloudinaryConfig({
      CLOUDINARY_URL: 'cloudinary://key123:secret456@staylocal-cloud',
    })
    expect(cfg).toEqual({
      cloudName: 'staylocal-cloud',
      apiKey: 'key123',
      apiSecret: 'secret456',
    })
    expect(
      isAllowedCloudinaryUrl(
        'https://res.cloudinary.com/staylocal-cloud/image/upload/v1/keepsake.webp',
        { CLOUDINARY_CLOUD_NAME: 'staylocal-cloud', CLOUDINARY_API_KEY: 'k', CLOUDINARY_API_SECRET: 's' },
      ),
    ).toBe(true)
    expect(isAllowedCloudinaryUrl('https://evil.example.com/photo.jpg')).toBe(false)
  })

  it('submits single-use feedback and claims invite atomically', async () => {
    const rawToken = 'valid-token-value-1234567890'
    mocks.inviteFind.mockResolvedValue({
      id: 'inv-2',
      bookingId: 12,
      tripId: 7,
      productKind: 'TREK',
      customerName: 'Rohan Das',
      tokenHash: hashFeedbackToken(rawToken),
      usedAt: null,
      expiresAt: new Date(Date.now() + 60_000),
    })
    mocks.inviteUpdateMany.mockResolvedValue({ count: 1 })
    mocks.feedbackCreate.mockResolvedValue({
      id: 'fb-1',
      shareId: 'share-abc123',
      photos: [],
    })

    const res = await submitFeedback(
      jsonReq('https://staylocal.in/api/feedback/submit', {
        token: rawToken,
        overallRating: 5,
        guideRating: 5,
        safetyRating: 5,
        pacingRating: 4,
        communication: 'Very clear & helpful',
        highlight: 'Summit sunrise',
        comment: 'Well organized trek with attentive trek leaders.',
        recommend: 'Yes, definitely',
        consentPublishReview: true,
        consentFeaturePhotos: true,
        photos: [
          {
            cloudinaryUrl: 'https://res.cloudinary.com/demo/image/upload/v1/card.webp',
            cloudinaryPublicId: 'staylocal/feedback/inv-2/card',
            templateKey: 'emerald-stamp',
            tagline: 'Beyond the Ordinary',
          },
        ],
      }),
    )

    expect(res.status).toBe(201)
    const data = await res.json()
    expect(data.shareId).toBe('share-abc123')
    expect(data.shareUrl).toContain('/share/share-abc123')
  })

  it('enforces photo consent before admin can showcase an image', async () => {
    mocks.feedbackFind.mockResolvedValue({
      id: 'fb-no-consent',
      consentFeaturePhotos: false,
      status: 'active',
      photos: [{ id: 'photo-1', showcased: false }],
    })

    const res = await patchFeedback(
      jsonReq(
        'https://staylocal.in/api/admin/feedback/fb-no-consent',
        { photoId: 'photo-1', showcased: true },
        'PATCH',
      ),
      { params: Promise.resolve({ id: 'fb-no-consent' }) },
    )
    expect(res.status).toBe(409)
    expect(mocks.photoUpdate).not.toHaveBeenCalled()
  })

  it('supports manual WhatsApp link generation targeted to booking phone without requiring domain email', async () => {
    mocks.bookingFind.mockResolvedValue({
      id: 14,
      name: 'Neha Patel',
      phone: '9876543210',
      email: '',
      tripSlug: 'bungee-rishikesh',
      status: 'confirmed',
      feedbackInvite: null,
      feedback: null,
    })
    mocks.tripFind.mockResolvedValue({
      id: 8,
      title: 'Bungee Jumping',
      location: 'Rishikesh',
      classification: { kind: 'ACTIVITY' },
    })
    mocks.bookingUpdate.mockResolvedValue({ id: 14, status: 'completed', email: '' })
    mocks.inviteUpsert.mockResolvedValue({ id: 'inv-wa' })

    const res = await completeBooking(
      jsonReq('https://staylocal.in/api/admin/bookings/14/complete', {
        deliveryMode: 'whatsapp',
      }),
      { params: Promise.resolve({ id: '14' }) },
    )

    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.emailSent).toBe(false)
    expect(body.emailStatus).toBe('whatsapp_manual')
    expect(body.feedbackUrl).toContain('/feedback?token=')
    expect(body.whatsappUrl).toMatch(/^https:\/\/wa\.me\/919876543210\?text=/)
    expect(decodeURIComponent(body.whatsappUrl)).toContain(body.feedbackUrl)

    expect(formatWhatsAppDigits('+91 98765-43210')).toBe('919876543210')
    expect(
      buildCustomerFeedbackWhatsAppUrl({
        phone: '9876543210',
        customerName: 'Neha Patel',
        tripTitle: 'Bungee Jumping',
        feedbackUrl: 'https://staylocal.in/feedback?token=abc',
      }),
    ).toContain('https://wa.me/919876543210?text=')
  })

  it('supports Step 1 star-rating submission followed by Step 2 optional keepsake attachment', async () => {
    const rawToken = 'two-step-token-value-1234567890'
    mocks.inviteFind.mockResolvedValue({
      id: 'inv-step2',
      bookingId: 21,
      tripId: 9,
      productKind: 'TREK',
      customerName: 'Kabir Roy',
      tokenHash: hashFeedbackToken(rawToken),
      usedAt: null,
      expiresAt: new Date(Date.now() + 60_000),
    })
    mocks.inviteUpdateMany.mockResolvedValue({ count: 1 })
    mocks.feedbackCreate.mockResolvedValue({
      id: 'fb-step2',
      shareId: 'share-step2',
      photos: [],
    })

    const step1Res = await submitFeedback(
      jsonReq('https://staylocal.in/api/feedback/submit', {
        token: rawToken,
        overallRating: 5,
        guideRating: 5,
        safetyRating: 5,
        pacingRating: 4,
        communication: '5/5',
        comment: '',
        recommend: 'Yes, definitely',
        consentPublishReview: true,
      }),
    )
    expect(step1Res.status).toBe(201)

    const overLimitRes = await submitFeedback(
      jsonReq('https://staylocal.in/api/feedback/submit', {
        token: rawToken,
        overallRating: 5,
        guideRating: 5,
        safetyRating: 5,
        pacingRating: 4,
        communication: '5/5',
        comment: 'a'.repeat(2001),
        recommend: 'Yes, definitely',
      }),
    )
    expect(overLimitRes.status).toBe(400)

    // Step 2: invite now has usedAt set recently, upload & attach keepsakes still succeed
    mocks.inviteFind.mockResolvedValue({
      id: 'inv-step2',
      bookingId: 21,
      tokenHash: hashFeedbackToken(rawToken),
      usedAt: new Date(),
      expiresAt: new Date(Date.now() + 60_000),
      feedback: { id: 'fb-step2', consentFeaturePhotos: false, photos: [] },
    })
    const target = await resolveUploadTargetByToken(rawToken)
    expect(target).toEqual({ allowed: true, inviteId: 'inv-step2' })

    mocks.feedbackUpdate.mockResolvedValue({
      id: 'fb-step2',
      shareId: 'share-step2',
      photos: [{ id: 'p-1' }],
    })

    const step2Res = await attachKeepsakes(
      jsonReq('https://staylocal.in/api/feedback/keepsakes', {
        token: rawToken,
        consentFeaturePhotos: true,
        photos: [
          {
            cloudinaryUrl: 'https://res.cloudinary.com/demo/image/upload/v1/keepsake.webp',
            cloudinaryPublicId: 'staylocal/feedback/inv-step2/keepsake',
            templateKey: 'polaroid-story',
            tagline: 'Beyond the Ordinary',
          },
        ],
      }),
    )
    expect(step2Res.status).toBe(201)
    const step2Body = await step2Res.json()
    expect(step2Body.shareId).toBe('share-step2')
  })

  it('hard-deletes a booking and all related trek/activity/feedback children cleanly', async () => {
    mocks.bookingFind.mockResolvedValue({
      id: 42,
      feedback: { photos: [{ cloudinaryPublicId: 'staylocal/feedback/img1' }] },
    })

    const badIdRes = await deleteBooking(
      new NextRequest('https://staylocal.in/api/admin/bookings/bad', { method: 'DELETE' }),
      { params: Promise.resolve({ id: 'bad' }) },
    )
    expect(badIdRes.status).toBe(400)

    const delRes = await deleteBooking(
      new NextRequest('https://staylocal.in/api/admin/bookings/42', { method: 'DELETE' }),
      { params: Promise.resolve({ id: '42' }) },
    )
    expect(delRes.status).toBe(200)
    expect(await delRes.json()).toEqual({ success: true, deletedId: 42 })

    expect(mocks.trekEnquiryDeleteMany).toHaveBeenCalledWith({ where: { bookingId: 42 } })
    expect(mocks.activityEnquiryDeleteMany).toHaveBeenCalledWith({ where: { bookingId: 42 } })
    expect(mocks.photoDeleteMany).toHaveBeenCalledWith({ where: { feedback: { bookingId: 42 } } })
    expect(mocks.feedbackDeleteMany).toHaveBeenCalledWith({ where: { bookingId: 42 } })
    expect(mocks.inviteDeleteMany).toHaveBeenCalledWith({ where: { bookingId: 42 } })
    expect(mocks.bookingDelete).toHaveBeenCalledWith({ where: { id: 42 } })
  })

  it('hard-deletes feedback and child keepsake photos cleanly', async () => {
    mocks.feedbackFind.mockResolvedValue({
      id: 'fb-del-1',
      photos: [{ cloudinaryPublicId: 'staylocal/feedback/img2' }],
    })

    const delRes = await deleteFeedback(
      new NextRequest('https://staylocal.in/api/admin/feedback/fb-del-1', { method: 'DELETE' }),
      { params: Promise.resolve({ id: 'fb-del-1' }) },
    )
    expect(delRes.status).toBe(200)
    expect(await delRes.json()).toEqual({ success: true, deletedId: 'fb-del-1' })

    expect(mocks.photoDeleteMany).toHaveBeenCalledWith({ where: { feedbackId: 'fb-del-1' } })
    expect(mocks.feedbackDelete).toHaveBeenCalledWith({ where: { id: 'fb-del-1' } })
  })
})
