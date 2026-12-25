import { NextRequest, NextResponse } from 'next/server'

import { adminError } from '@/lib/admin-errors'
import { feedbackSystemEnabled } from '@/lib/feedback/flags'
import { attachKeepsakesSchema } from '@/lib/feedback/schema'
import { attachKeepsakesByToken } from '@/lib/feedback/store'

export async function POST(req: NextRequest) {
  if (!feedbackSystemEnabled()) {
    return NextResponse.json(
      { error: 'Keepsake uploads are currently disabled.' },
      { status: 503 },
    )
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 })
  }

  const parsed = attachKeepsakesSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Please check your keepsake photo payload.' },
      { status: 400 },
    )
  }

  try {
    const saved = await attachKeepsakesByToken(parsed.data)
    return NextResponse.json({ success: true, ...saved }, { status: 201 })
  } catch (error) {
    return adminError(error)
  }
}
