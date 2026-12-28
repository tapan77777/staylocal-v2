import { Prisma } from '@prisma/client'
import { NextRequest, NextResponse } from 'next/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  access: vi.fn(),
  transaction: vi.fn(),
  tripFindUnique: vi.fn(),
  tripDelete: vi.fn(),
  trekEnquiryDeleteMany: vi.fn(),
  activityEnquiryDeleteMany: vi.fn(),
  trekContentDeleteMany: vi.fn(),
  activityContentDeleteMany: vi.fn(),
  trekDepartureDeleteMany: vi.fn(),
  activitySessionDeleteMany: vi.fn(),
  tripPackageDeleteMany: vi.fn(),
  experienceDelete: vi.fn(),
  userFindUnique: vi.fn(),
  userCount: vi.fn(),
  userDelete: vi.fn(),
}))

vi.mock('@/lib/admin-access', () => ({ adminAccess: mocks.access }))
vi.mock('@/lib/prisma', () => ({
  prisma: {
    $transaction: mocks.transaction,
    experience: {
      delete: mocks.experienceDelete,
    },
  },
}))

import { DELETE as deleteExperience } from '@/app/api/admin/experiences/[id]/route'
import { DELETE as deleteTrip } from '@/app/api/admin/trips/[id]/route'
import { DELETE as deleteUser } from '@/app/api/admin/users/[id]/route'

function allowAdmin(id = '1', email = 'admin@staylocal.in') {
  mocks.access.mockResolvedValue({
    ok: true,
    session: { user: { id, email, role: 'admin' } },
  })
}

function denyAccess(status: 401 | 403) {
  mocks.access.mockResolvedValue({
    ok: false,
    response: NextResponse.json(
      { error: status === 401 ? 'Unauthorized' : 'Forbidden' },
      { status },
    ),
  })
}

describe('Admin hard-delete routes', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    allowAdmin()
    mocks.transaction.mockImplementation(
      async (cb: (tx: unknown) => Promise<unknown>) =>
        cb({
          trip: { findUnique: mocks.tripFindUnique, delete: mocks.tripDelete },
          trekEnquiry: { deleteMany: mocks.trekEnquiryDeleteMany },
          activityEnquiry: { deleteMany: mocks.activityEnquiryDeleteMany },
          trekContent: { deleteMany: mocks.trekContentDeleteMany },
          activityContent: { deleteMany: mocks.activityContentDeleteMany },
          trekDeparture: { deleteMany: mocks.trekDepartureDeleteMany },
          activitySession: { deleteMany: mocks.activitySessionDeleteMany },
          tripPackage: { deleteMany: mocks.tripPackageDeleteMany },
          user: {
            findUnique: mocks.userFindUnique,
            count: mocks.userCount,
            delete: mocks.userDelete,
          },
        }),
    )
  })

  describe('DELETE /api/admin/trips/[id]', () => {
    it('denies unauthenticated or non-admin requests', async () => {
      denyAccess(401)
      const unauth = await deleteTrip(
        new NextRequest('https://staylocal.in/api/admin/trips/5', { method: 'DELETE' }),
        { params: Promise.resolve({ id: '5' }) },
      )
      expect(unauth.status).toBe(401)

      denyAccess(403)
      const forbidden = await deleteTrip(
        new NextRequest('https://staylocal.in/api/admin/trips/5', { method: 'DELETE' }),
        { params: Promise.resolve({ id: '5' }) },
      )
      expect(forbidden.status).toBe(403)
      expect(mocks.access).toHaveBeenCalledWith('admin', expect.any(NextRequest))
    })

    it('rejects invalid IDs with 400 and missing trips with 404', async () => {
      const bad = await deleteTrip(
        new NextRequest('https://staylocal.in/api/admin/trips/abc', { method: 'DELETE' }),
        { params: Promise.resolve({ id: 'abc' }) },
      )
      expect(bad.status).toBe(400)

      mocks.tripFindUnique.mockResolvedValue(null)
      const missing = await deleteTrip(
        new NextRequest('https://staylocal.in/api/admin/trips/99', { method: 'DELETE' }),
        { params: Promise.resolve({ id: '99' }) },
      )
      expect(missing.status).toBe(404)
      expect(mocks.tripDelete).not.toHaveBeenCalled()
    })

    it('hard-deletes restricted child tables before deleting the trip', async () => {
      mocks.tripFindUnique.mockResolvedValue({ id: 12 })
      mocks.tripDelete.mockResolvedValue({ id: 12 })

      const res = await deleteTrip(
        new NextRequest('https://staylocal.in/api/admin/trips/12', { method: 'DELETE' }),
        { params: Promise.resolve({ id: '12' }) },
      )
      expect(res.status).toBe(200)
      expect(await res.json()).toEqual({ success: true, deletedId: 12 })

      expect(mocks.trekEnquiryDeleteMany).toHaveBeenCalledWith({ where: { tripId: 12 } })
      expect(mocks.activityEnquiryDeleteMany).toHaveBeenCalledWith({ where: { tripId: 12 } })
      expect(mocks.trekContentDeleteMany).toHaveBeenCalledWith({ where: { tripId: 12 } })
      expect(mocks.activityContentDeleteMany).toHaveBeenCalledWith({ where: { tripId: 12 } })
      expect(mocks.trekDepartureDeleteMany).toHaveBeenCalledWith({ where: { tripId: 12 } })
      expect(mocks.activitySessionDeleteMany).toHaveBeenCalledWith({ where: { tripId: 12 } })
      expect(mocks.tripPackageDeleteMany).toHaveBeenCalledWith({ where: { tripId: 12 } })
      expect(mocks.tripDelete).toHaveBeenCalledWith({ where: { id: 12 } })
    })
  })

  describe('DELETE /api/admin/experiences/[id]', () => {
    it('denies non-admin requests and rejects invalid IDs', async () => {
      denyAccess(403)
      const forbidden = await deleteExperience(
        new NextRequest('https://staylocal.in/api/admin/experiences/7', { method: 'DELETE' }),
        { params: Promise.resolve({ id: '7' }) },
      )
      expect(forbidden.status).toBe(403)
      expect(mocks.access).toHaveBeenCalledWith('admin', expect.any(NextRequest))

      allowAdmin()
      const bad = await deleteExperience(
        new NextRequest('https://staylocal.in/api/admin/experiences/0', { method: 'DELETE' }),
        { params: Promise.resolve({ id: '0' }) },
      )
      expect(bad.status).toBe(400)
    })

    it('maps missing record errors to 404 and hard-deletes valid records', async () => {
      const p2025 = new Prisma.PrismaClientKnownRequestError('Record not found', {
        code: 'P2025',
        clientVersion: '5.22.0',
      })
      mocks.experienceDelete.mockRejectedValueOnce(p2025)

      const missing = await deleteExperience(
        new NextRequest('https://staylocal.in/api/admin/experiences/404', { method: 'DELETE' }),
        { params: Promise.resolve({ id: '404' }) },
      )
      expect(missing.status).toBe(404)

      mocks.experienceDelete.mockResolvedValueOnce({ id: 7 })
      const ok = await deleteExperience(
        new NextRequest('https://staylocal.in/api/admin/experiences/7', { method: 'DELETE' }),
        { params: Promise.resolve({ id: '7' }) },
      )
      expect(ok.status).toBe(200)
      expect(await ok.json()).toEqual({ success: true, deletedId: 7 })
      expect(mocks.experienceDelete).toHaveBeenLastCalledWith({ where: { id: 7 } })
    })
  })

  describe('DELETE /api/admin/users/[id]', () => {
    it('denies non-admin requests, invalid IDs, and missing users', async () => {
      denyAccess(401)
      const unauth = await deleteUser(
        new NextRequest('https://staylocal.in/api/admin/users/2', { method: 'DELETE' }),
        { params: Promise.resolve({ id: '2' }) },
      )
      expect(unauth.status).toBe(401)

      denyAccess(403)
      const forbidden = await deleteUser(
        new NextRequest('https://staylocal.in/api/admin/users/2', { method: 'DELETE' }),
        { params: Promise.resolve({ id: '2' }) },
      )
      expect(forbidden.status).toBe(403)
      expect(mocks.access).toHaveBeenCalledWith('admin', expect.any(NextRequest))

      allowAdmin()
      const bad = await deleteUser(
        new NextRequest('https://staylocal.in/api/admin/users/-1', { method: 'DELETE' }),
        { params: Promise.resolve({ id: '-1' }) },
      )
      expect(bad.status).toBe(400)

      mocks.userFindUnique.mockResolvedValueOnce(null)
      const missing = await deleteUser(
        new NextRequest('https://staylocal.in/api/admin/users/55', { method: 'DELETE' }),
        { params: Promise.resolve({ id: '55' }) },
      )
      expect(missing.status).toBe(404)
    })

    it('blocks self-deletion and deleting the last remaining admin', async () => {
      allowAdmin('1', 'admin@staylocal.in')
      mocks.userFindUnique.mockResolvedValueOnce({
        id: 1,
        email: 'admin@staylocal.in',
        role: 'admin',
      })

      const selfRes = await deleteUser(
        new NextRequest('https://staylocal.in/api/admin/users/1', { method: 'DELETE' }),
        { params: Promise.resolve({ id: '1' }) },
      )
      expect(selfRes.status).toBe(409)
      expect(mocks.userDelete).not.toHaveBeenCalled()

      mocks.userFindUnique.mockResolvedValueOnce({
        id: 2,
        email: 'other-admin@staylocal.in',
        role: 'admin',
      })
      mocks.userCount.mockResolvedValueOnce(1)

      const lastAdminRes = await deleteUser(
        new NextRequest('https://staylocal.in/api/admin/users/2', { method: 'DELETE' }),
        { params: Promise.resolve({ id: '2' }) },
      )
      expect(lastAdminRes.status).toBe(409)
      expect(mocks.userDelete).not.toHaveBeenCalled()
    })

    it('hard-deletes another user cleanly inside Serializable transaction', async () => {
      allowAdmin('1', 'admin@staylocal.in')
      mocks.userFindUnique.mockResolvedValueOnce({
        id: 3,
        email: 'editor@staylocal.in',
        role: 'editor',
      })
      mocks.userDelete.mockResolvedValueOnce({ id: 3 })

      const ok = await deleteUser(
        new NextRequest('https://staylocal.in/api/admin/users/3', { method: 'DELETE' }),
        { params: Promise.resolve({ id: '3' }) },
      )
      expect(ok.status).toBe(200)
      expect(await ok.json()).toEqual({ success: true, deletedId: 3 })
      expect(mocks.transaction).toHaveBeenCalledWith(expect.any(Function), {
        isolationLevel: 'Serializable',
      })
      expect(mocks.userDelete).toHaveBeenCalledWith({ where: { id: 3 } })
    })
  })
})
