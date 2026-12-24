import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

const mocks = vi.hoisted(() => ({
  access: vi.fn(),
  transaction: vi.fn(),
  bookingFind: vi.fn(),
  bookingUpdate: vi.fn(),
  tripFind: vi.fn(),
  inviteFind: vi.fn(),
  inviteUpsert: vi.fn(),
  inviteUpdate: vi.fn(),
  inviteUpdateMany: vi.fn(),
  feedbackCreate: vi.fn(),
  feedbackFind: vi.fn(),
  feedbackFindOrThrow: vi.fn(),
  feedbackUpdate: vi.fn(),
  photoUpdate: vi.fn(),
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

import { POST as completeBooking } from '@/app/api/admin/bookings/[id]/complete/route'
import { POST as submitFeedback } from '@/app/api/feedback/submit/route'
import { PATCH as patchFeedback } from '@/app/api/admin/feedback/[id]/route'
import { resolveCloudinaryConfig, isAllowedCloudinaryUrl } from '@/lib/feedback/cloudinary'
import { sendFeedbackInviteEmail } from '@/lib/feedback/email'
import { hashFeedbackToken } from '@/lib/feedback/store'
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
        booking: { findUnique: mocks.bookingFind, update: mocks.bookingUpdate },
        trip: { findUnique: mocks.tripFind },
        feedbackInvite: {
          findUnique: mocks.inviteFind,
          upsert: mocks.inviteUpsert,
          updateMany: mocks.inviteUpdateMany,
        },
        tripFeedback: {
          create: mocks.feedbackCreate,
          findUnique: mocks.feedbackFind,
          findUniqueOrThrow: mocks.feedbackFindOrThrow,
          update: mocks.feedbackUpdate,
        },
        feedbackPhoto: {
          update: mocks.photoUpdate,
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
})
