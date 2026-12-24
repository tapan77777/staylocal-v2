import { NextRequest, NextResponse } from 'next/server'

import { ImageError, prepareImage, readImage } from '@/lib/image-upload'
import {
  resolveCloudinaryConfig,
  uploadKeepsakeToCloudinary,
} from '@/lib/feedback/cloudinary'
import { feedbackSystemEnabled } from '@/lib/feedback/flags'
import { resolveInviteByToken } from '@/lib/feedback/store'

export const runtime = 'nodejs'

export async function POST(req: NextRequest) {
  if (!feedbackSystemEnabled()) {
    return NextResponse.json(
      { error: 'Feedback photo uploads are currently disabled.' },
      { status: 503 },
    )
  }

  const token = req.headers.get('x-feedback-token')?.trim() ?? ''
  const resolved = await resolveInviteByToken(token)
  if (resolved.state !== 'valid') {
    const status = resolved.state === 'expired' ? 410 : resolved.state === 'used' ? 409 : 401
    return NextResponse.json(
      { error: 'Valid feedback link is required to upload keepsake photos.' },
      { status },
    )
  }

  if (!resolveCloudinaryConfig()) {
    return NextResponse.json(
      {
        error:
          'Cloudinary storage is not configured yet. Ask your administrator to connect Cloudinary credentials.',
      },
      { status: 503 },
    )
  }

  try {
    const contentType = req.headers.get('content-type')?.split(';')[0] ?? ''
    const cleanedBuffer = await prepareImage(await readImage(req), contentType)
    const folder = `staylocal/feedback/${resolved.invite.id}`
    const uploaded = await uploadKeepsakeToCloudinary(cleanedBuffer, folder)
    return NextResponse.json(uploaded, { status: 201 })
  } catch (error) {
    if (error instanceof ImageError) {
      return NextResponse.json({ error: error.message }, { status: error.status })
    }
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : 'Keepsake upload failed. Please retry.',
      },
      { status: 502 },
    )
  }
}
