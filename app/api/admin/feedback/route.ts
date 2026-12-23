import { NextRequest, NextResponse } from 'next/server'

import { adminAccess } from '@/lib/admin-access'
import { adminError } from '@/lib/admin-errors'
import { feedbackSystemEnabled } from '@/lib/feedback/flags'
import { listAdminFeedbacks } from '@/lib/feedback/store'

export async function GET(req: NextRequest) {
  const access = await adminAccess('admin', req)
  if (!access.ok) return access.response

  if (!feedbackSystemEnabled()) {
    return NextResponse.json(
      { error: 'Feedback system is disabled until FEEDBACK_SYSTEM_ENABLED=1 is set.' },
      { status: 503 },
    )
  }

  try {
    const items = await listAdminFeedbacks()
    return NextResponse.json(items, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    return adminError(error)
  }
}
