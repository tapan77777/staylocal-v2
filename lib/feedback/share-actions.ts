import { brand } from '@/lib/config'
import { FEEDBACK_BRANDING } from './branding'
import type { FeedbackTemplateKey, KeepsakePhotoItem } from './demo-data'
import { dataUrlToJpegFile } from './template-canvas'

export interface KeepsakeCaptionInput {
  tripTitle: string
  location: string
  tagline: string
  overallRating?: number
  shareUrl?: string
}

export function buildKeepsakeCaption({
  tripTitle,
  location,
  tagline,
  overallRating,
  shareUrl,
}: KeepsakeCaptionInput): string {
  const ratingPart = overallRating ? ` (${overallRating}/5★)` : ''
  const targetUrl = shareUrl || brand.siteUrl
  return `${tagline} — Loved my ${tripTitle} in ${location} with ${FEEDBACK_BRANDING.instagramHandle}!${ratingPart} ${targetUrl}`
}

export function downloadKeepsakeImage(
  item: KeepsakePhotoItem,
  template: FeedbackTemplateKey,
): void {
  const link = document.createElement('a')
  link.href = item.renderedUrl || item.sourceUrl
  link.download = `staylocal-${template}-${item.id}.jpg`
  link.click()
}

export async function copyKeepsakeCaption(caption: string): Promise<string> {
  try {
    await navigator.clipboard.writeText(caption)
    return 'Caption & @stay_local_now tag copied! Paste it into your Instagram post or Story.'
  } catch {
    return caption
  }
}

export function cloudinaryDownloadUrl(url: string): string {
  if (!url.includes('/upload/')) return url
  return url.replace('/upload/', '/upload/fl_attachment/')
}

export function cloudinaryOgJpegUrl(url: string): string {
  if (!url.includes('/upload/')) return url
  return url.replace('/upload/', '/upload/f_jpg,q_90/')
}

export type DeviceShareOutcome = 'shared-file' | 'shared-link' | 'cancelled' | 'unsupported'

export async function shareKeepsakeOnDevice(
  item: KeepsakePhotoItem,
  tripTitle: string,
  caption: string,
  productKind?: string,
): Promise<DeviceShareOutcome> {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
    return 'unsupported'
  }
  try {
    const suffix = productKind ? productKind.toLowerCase() : 'keepsake'
    const file = await dataUrlToJpegFile(
      item.renderedUrl || item.sourceUrl,
      `staylocal-${suffix}.jpg`,
    )
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({
        title: `${tripTitle} — StayLocal`,
        text: caption,
        files: [file],
      })
      return 'shared-file'
    }
    await navigator.share({
      title: `${tripTitle} — StayLocal`,
      text: caption,
      url: brand.siteUrl,
    })
    return 'shared-link'
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      return 'cancelled'
    }
    return 'unsupported'
  }
}
