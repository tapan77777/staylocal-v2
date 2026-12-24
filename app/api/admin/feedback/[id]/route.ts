import { NextRequest, NextResponse } from 'next/server'

import { adminAccess } from '@/lib/admin-access'
import { adminError } from '@/lib/admin-errors'
import { feedbackSystemEnabled } from '@/lib/feedback/flags'
import { adminFeedbackPatchSchema } from '@/lib/feedback/schema'
import { deleteAdminFeedback, updateAdminFeedback } from '@/lib/feedback/store'

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const access = await adminAccess('admin', req)
  if (!access.ok) return access.response

  if (!feedbackSystemEnabled()) {
    return NextResponse.json(
      { error: 'Feedback system is disabled until FEEDBACK_SYSTEM_ENABLED=1 is set.' },
      { status: 503 },
    )
  }

  const { id } = await params
  if (!id || !/^[a-z0-9_-]{8,80}$/i.test(id)) {
    return NextResponse.json({ error: 'Invalid feedback ID.' }, { status: 400 })
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 })
  }

  const parsed = adminFeedbackPatchSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid update payload.' },
      { status: 400 },
    )
  }

  try {
    const updated = await updateAdminFeedback(id, parsed.data)
    return NextResponse.json(updated)
  } catch (error) {
    return adminError(error)
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const access = await adminAccess('admin', req)
  if (!access.ok) return access.response

  if (!feedbackSystemEnabled()) {
    return NextResponse.json(
      { error: 'Feedback system is disabled until FEEDBACK_SYSTEM_ENABLED=1 is set.' },
      { status: 503 },
    )
  }

  const { id } = await params
  if (!id || !/^[a-z0-9_-]{8,80}$/i.test(id)) {
    return NextResponse.json({ error: 'Invalid feedback ID.' }, { status: 400 })
  }

  try {
    const deleted = await deleteAdminFeedback(id)
    return NextResponse.json({ success: true, ...deleted })
  } catch (error) {
    return adminError(error)
  }
}
