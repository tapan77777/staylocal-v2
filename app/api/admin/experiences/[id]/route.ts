import { NextRequest, NextResponse } from 'next/server'

import { adminAccess } from '@/lib/admin-access'
import { adminError, positiveId } from '@/lib/admin-errors'
import { prisma } from '@/lib/prisma'

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const access = await adminAccess('admin', req)
  if (!access.ok) return access.response

  const id = positiveId((await params).id)
  if (!id) return NextResponse.json({ error: 'Invalid experience ID.' }, { status: 400 })

  try {
    await prisma.experience.delete({ where: { id } })
    return NextResponse.json({ success: true, deletedId: id })
  } catch (error) {
    return adminError(error)
  }
}
