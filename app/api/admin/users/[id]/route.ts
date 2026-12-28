import { NextRequest, NextResponse } from 'next/server'

import { adminAccess } from '@/lib/admin-access'
import { adminError, AdminError, positiveId } from '@/lib/admin-errors'
import { prisma } from '@/lib/prisma'

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const access = await adminAccess('admin', req)
  if (!access.ok) return access.response

  const id = positiveId((await params).id)
  if (!id) return NextResponse.json({ error: 'Invalid user ID.' }, { status: 400 })

  const sessionUser = access.session.user as { id?: string; email?: string } | undefined

  try {
    await prisma.$transaction(
      async tx => {
        const target = await tx.user.findUnique({
          where: { id },
          select: { id: true, email: true, role: true },
        })
        if (!target) throw new AdminError('User not found.', 404)

        if (
          sessionUser?.id === String(id) ||
          (sessionUser?.email && sessionUser.email === target.email)
        ) {
          throw new AdminError('You cannot delete your own signed-in account.', 409)
        }

        if (target.role === 'admin') {
          const adminCount = await tx.user.count({ where: { role: 'admin' } })
          if (adminCount <= 1) {
            throw new AdminError('At least one admin account must remain.', 409)
          }
        }

        await tx.user.delete({ where: { id } })
      },
      { isolationLevel: 'Serializable' },
    )

    return NextResponse.json({ success: true, deletedId: id })
  } catch (error) {
    return adminError(error)
  }
}
