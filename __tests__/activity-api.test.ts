import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

import { activityPublicationProblems, activityWriteSchema } from '@/lib/activities/schema'
import { PREVIEW_ACTIVITIES } from '@/lib/activities/preview-data'
import { AdminError } from '@/lib/admin-errors'

const mocks = vi.hoisted(() => ({
  access: vi.fn(),
  save: vi.fn(),
  read: vi.fn(),
  transaction: vi.fn(),
  content: vi.fn(),
  pkg: vi.fn(),
  session: vi.fn(),
  recent: vi.fn(),
  create: vi.fn(),
  snapshot: vi.fn(),
  tripFind: vi.fn(),
  kindFind: vi.fn(),
}))

vi.mock('@/lib/admin-access', () => ({ adminAccess: mocks.access }))
vi.mock('@/lib/activities/store', () => ({ saveActivity: mocks.save, readAdminActivity: mocks.read }))
vi.mock('@/lib/prisma', () => ({
  prisma: {
    $transaction: mocks.transaction,
    trip: { findUnique: mocks.tripFind },
    tripClassification: { findUnique: mocks.kindFind },
  },
}))

import { POST } from '@/app/api/admin/activities/route'
import { GET, PUT } from '@/app/api/admin/activities/[id]/route'
import { POST as submitBooking } from '@/app/api/bookings/route'
import { saveActivityEnquiry } from '@/lib/activities/enquiry'

const baseActivity = PREVIEW_ACTIVITIES[0]
const validPayload = activityWriteSchema.parse({
  title: baseActivity.title,
  slug: baseActivity.slug,
  summary: baseActivity.summary,
  destination: baseActivity.destination,
  startingPrice: baseActivity.startingPrice,
  status: 'published',
  content: { ...baseActivity.content, previewOnly: false },
  privatePricing: [{ optionKey: 'raft-9km', operatorNetRate: 550 }],
  sessions: baseActivity.sessions,
  publishConfirmed: true,
})

const enquiryInput = {
  name: 'Aarav Sharma',
  phone: '9876543210',
  email: 'aarav@example.com',
  tripSlug: validPayload.slug,
  people: 3,
  month: '',
  message: 'Morning batch preferred',
  packageId: 91,
}

const makeReq = (url: string, body: unknown, method = 'POST') =>
  new NextRequest(url, {
    method,
    ...(method === 'GET' || method === 'HEAD'
      ? {}
      : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
  })

beforeEach(() => {
  vi.clearAllMocks()
  vi.stubEnv('ADVENTURE_SYSTEM_ENABLED', '1')
  mocks.access.mockResolvedValue({ ok: true })
  mocks.save.mockResolvedValue({ id: 1 })
  mocks.read.mockResolvedValue({ id: 1 })
  mocks.content.mockResolvedValue({
    tripId: 1,
    packageId: 90,
    trip: { status: 'published' },
    package: { id: 90, status: 'published', priceAdult: 800, label: 'Standard', priceOnRequest: false },
    config: { storageVersion: 1, content: validPayload.content, privatePricing: validPayload.privatePricing },
  })
  mocks.pkg.mockResolvedValue({
    id: 91,
    tripId: 1,
    slug: 'activity-option-raft-9km',
    label: '9 km - Basic Rafting',
    status: 'published',
    priceAdult: 800,
    priceOnRequest: false,
  })
  mocks.session.mockResolvedValue({
    id: 'slot-morning',
    tripId: 1,
    key: 'morning',
    label: 'Morning Batch (08:30 AM)',
    status: 'ACTIVE',
    priceAdult: null,
    maxGuests: 10,
  })
  mocks.recent.mockResolvedValue(null)
  mocks.create.mockResolvedValue({ id: 501 })
  mocks.transaction.mockImplementation(cb =>
    cb({
      activityContent: { findUnique: mocks.content },
      tripPackage: { findUnique: mocks.pkg },
      activitySession: { findUnique: mocks.session },
      booking: { findFirst: mocks.recent, create: mocks.create },
      activityEnquiry: { create: mocks.snapshot },
    }),
  )
})

afterEach(() => vi.unstubAllEnvs())

describe('activity schema & publication gates', () => {
  it('validates clean payload and flags previewOnly or missing safety details', () => {
    expect(activityPublicationProblems(validPayload)).toEqual([])

    const previewDraft = {
      ...validPayload,
      content: { ...validPayload.content, previewOnly: true, safetyCertification: '' },
    }
    const issues = activityPublicationProblems(previewDraft)
    expect(issues.join(' ')).toContain('Preview-only')
    expect(issues.join(' ')).toContain('safety certification')

    expect(() =>
      activityWriteSchema.parse({
        ...validPayload,
        content: { ...validPayload.content, minAge: 30, maxAge: 18 },
      }),
    ).toThrow()
  })
})

describe('activity admin routes', () => {
  it('enforces content authorization and validates IDs', async () => {
    mocks.access.mockResolvedValue({ ok: false, response: Response.json({ error: 'Unauthorized' }, { status: 401 }) })
    expect((await POST(makeReq('https://staylocal.test/api/admin/activities', validPayload))).status).toBe(401)
    expect((await GET(makeReq('https://staylocal.test/api/admin/activities/1', {}, 'GET'), { params: Promise.resolve({ id: '1' }) })).status).toBe(401)
    expect((await PUT(makeReq('https://staylocal.test/api/admin/activities/1', validPayload, 'PUT'), { params: Promise.resolve({ id: '1' }) })).status).toBe(401)
    expect(mocks.save).not.toHaveBeenCalled()
  })

  it('delegates saveActivity and propagates 409 conflicts', async () => {
    expect((await POST(makeReq('https://staylocal.test/api/admin/activities', validPayload))).status).toBe(200)
    expect((await PUT(makeReq('https://staylocal.test/api/admin/activities/bad', validPayload, 'PUT'), { params: Promise.resolve({ id: 'bad' }) })).status).toBe(400)
    mocks.save.mockRejectedValue(new AdminError('Conflict', 409))
    expect((await PUT(makeReq('https://staylocal.test/api/admin/activities/1', validPayload, 'PUT'), { params: Promise.resolve({ id: '1' }) })).status).toBe(409)
  })
})

describe('independent activity booking & /api/bookings routing', () => {
  it('persists independent Booking + ActivityEnquiry with server-computed price', async () => {
    const result = await saveActivityEnquiry(1, enquiryInput, {
      activityDate: '2030-05-15',
      sessionId: 'slot-morning',
    })
    expect(result).toMatchObject({ success: true, id: 501, estimatedPrice: 2400, packageId: 91 })
    expect(mocks.create.mock.calls[0][0].data).toMatchObject({
      tripSlug: validPayload.slug,
      month: '2030-05-15',
      estimatedPrice: 2400,
    })
    expect(mocks.snapshot.mock.calls[0][0].data).toMatchObject({
      bookingId: 501,
      tripId: 1,
      sessionId: 'slot-morning',
      sessionLabel: 'Morning Batch (08:30 AM)',
      activityDate: '2030-05-15',
      priceAdult: 800,
    })
  })

  it('rejects past dates, paused slots, excessive participants, and enquiryOnly bookings', async () => {
    await expect(
      saveActivityEnquiry(1, enquiryInput, { activityDate: '2020-01-01', sessionId: 'slot-morning' }),
    ).rejects.toMatchObject({ status: 400 })

    mocks.session.mockResolvedValueOnce({ id: 'slot-morning', tripId: 1, label: 'Morning', status: 'PAUSED', maxGuests: 10 })
    await expect(
      saveActivityEnquiry(1, enquiryInput, { activityDate: '2030-05-15', sessionId: 'slot-morning' }),
    ).rejects.toMatchObject({ status: 409 })

    mocks.session.mockResolvedValueOnce({ id: 'slot-morning', tripId: 1, label: 'Morning', status: 'ACTIVE', maxGuests: 2 })
    await expect(
      saveActivityEnquiry(1, enquiryInput, { activityDate: '2030-05-15', sessionId: 'slot-morning' }),
    ).rejects.toMatchObject({ status: 400 })

    mocks.content.mockResolvedValueOnce({
      tripId: 1,
      packageId: 90,
      trip: { status: 'published' },
      package: { id: 90, status: 'published', priceAdult: 0, label: 'Standard' },
      config: { storageVersion: 1, content: { ...validPayload.content, enquiryOnly: true }, privatePricing: [] },
    })
    await expect(
      saveActivityEnquiry(1, enquiryInput, { activityDate: '2030-05-15' }),
    ).rejects.toMatchObject({ status: 409 })
  })

  it('routes ACTIVITY bookings cleanly and blocks cross-product mismatched payloads', async () => {
    mocks.tripFind.mockResolvedValue({ id: 1, slug: validPayload.slug, status: 'published', packages: [] })
    mocks.kindFind.mockResolvedValue({ tripId: 1, kind: 'ACTIVITY' })

    const res = await submitBooking(
      makeReq('https://staylocal.test/api/bookings', {
        ...enquiryInput,
        activitySelection: { activityDate: '2030-05-15', sessionId: 'slot-morning' },
      }),
    )
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ success: true, estimatedPrice: 2400 })

    mocks.kindFind.mockResolvedValueOnce({ tripId: 1, kind: 'TOUR' })
    const badRes = await submitBooking(
      makeReq('https://staylocal.test/api/bookings', {
        ...enquiryInput,
        activitySelection: { activityDate: '2030-05-15' },
      }),
    )
    expect(badRes.status).toBe(400)
  })
})
