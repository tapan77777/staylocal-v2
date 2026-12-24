import { NextRequest, NextResponse } from 'next/server'

import { adminAccess } from '@/lib/admin-access'
import { adminError, positiveId } from '@/lib/admin-errors'
import { feedbackSystemEnabled } from '@/lib/feedback/flags'
import { completeBookingSchema } from '@/lib/feedback/schema'
import { createOrRefreshFeedbackInvite } from '@/lib/feedback/store'

export async function POST(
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

  const id = positiveId((await params).id)
  if (!id) return NextResponse.json({ error: 'Invalid booking ID.' }, { status: 400 })

  let rawBody: unknown = {}
  const textBody = await req.text()
  if (textBody.trim()) {
    try {
      rawBody = JSON.parse(textBody)
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 })
    }
  }

  const parsed = completeBookingSchema.safeParse(rawBody)
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid completion request.' },
      { status: 400 },
    )
  }

  const siteOrigin =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    process.env.NEXTAUTH_URL?.trim() ||
    req.nextUrl.origin

  try {
    const result = await createOrRefreshFeedbackInvite(id, {
      emailOverride: parsed.data.email,
      deliveryMode: parsed.data.deliveryMode,
      siteOrigin,
    })
    return NextResponse.json(result)
  } catch (error) {
    return adminError(error)
  }
}
