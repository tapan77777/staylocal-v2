import { brand } from '@/lib/config'
import type { FeedbackTemplateKey, KeepsakePhotoItem } from './demo-data'
import { dataUrlToJpegFile } from './template-canvas'

export interface KeepsakeCaptionInput {
  tripTitle: string
  location: string
  tagline: string
  overallRating?: number
}

export function buildKeepsakeCaption({
  tripTitle,
  location,
  tagline,
  overallRating,
}: KeepsakeCaptionInput): string {
  const ratingPart = overallRating ? ` (${overallRating}/5★)` : ''
  return `${tagline} — Loved my ${tripTitle} in ${location} with StayLocal!${ratingPart} ${brand.siteUrl}`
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
    return 'Caption & StayLocal link copied! Official social handles will be wired once confirmed.'
  } catch {
    return caption
  }
}

export async function shareKeepsakeOnDevice(
  item: KeepsakePhotoItem,
  tripTitle: string,
  caption: string,
  productKind?: string,
): Promise<string> {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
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
        return 'Shared keepsake card via your device share sheet.'
      }
      await navigator.share({
        title: `${tripTitle} — StayLocal`,
        text: caption,
        url: brand.siteUrl,
      })
      return 'Shared trip link via your device share sheet.'
    } catch {
      return 'Share sheet dismissed or unavailable — try Download JPEG or the social icons below.'
    }
  }
  return 'Device file sharing is available on supported mobile browsers — use Download JPEG + Copy Caption or a social icon below.'
}
