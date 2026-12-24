import { FEEDBACK_BRANDING } from './branding'
import type { FeedbackTemplateKey } from './demo-data'

export interface KeepsakeRenderOptions {
  template: FeedbackTemplateKey
  tripTitle: string
  location: string
  tagline: string
}

const CARD_WIDTH = 1080
const CARD_HEIGHT = 1350

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
) {
  const sw = img.naturalWidth || img.width
  const sh = img.naturalHeight || img.height
  if (!sw || !sh) return
  const srcRatio = sw / sh
  const dstRatio = dw / dh
  let sx = 0
  let sy = 0
  let cropW = sw
  let cropH = sh
  if (srcRatio > dstRatio) {
    cropW = sh * dstRatio
    sx = (sw - cropW) / 2
  } else {
    cropH = sw / dstRatio
    sy = (sh - cropH) / 2
  }
  ctx.drawImage(img, sx, sy, cropW, cropH, dx, dy, dw, dh)
}

function drawMountainLogo(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  const scale = size / 64
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)

  // Match app/icon.svg mountain mark
  ctx.fillStyle = '#0d3d2e'
  ctx.beginPath()
  ctx.roundRect(0, 0, 64, 64, 14)
  ctx.fill()

  ctx.strokeStyle = '#faf8ef'
  ctx.lineWidth = 4
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(10, 41)
  ctx.lineTo(26, 18)
  ctx.lineTo(36, 32)
  ctx.lineTo(42, 24)
  ctx.lineTo(54, 41)
  ctx.stroke()

  ctx.strokeStyle = '#20b889'
  ctx.beginPath()
  ctx.moveTo(16, 49)
  ctx.lineTo(48, 49)
  ctx.stroke()

  ctx.restore()
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Could not read selected image.'))
    img.src = src
  })
}

export async function renderBrandedKeepsake(
  sourceUrl: string,
  options: KeepsakeRenderOptions,
): Promise<string> {
  const canvas = document.createElement('canvas')
  canvas.width = CARD_WIDTH
  canvas.height = CARD_HEIGHT
  const ctx = canvas.getContext('2d')
  if (!ctx) return sourceUrl
  const img = await loadImage(sourceUrl)

  const title = options.tripTitle.trim() || 'StayLocal Journey'
  const location = options.location.trim()
  const tagline = options.tagline.trim() || 'Beyond the Ordinary'

  if (options.template === 'emerald-stamp') {
    drawImageCover(ctx, img, 0, 0, CARD_WIDTH, CARD_HEIGHT)

    const grad = ctx.createLinearGradient(0, CARD_HEIGHT * 0.56, 0, CARD_HEIGHT)
    grad.addColorStop(0, 'rgba(7, 42, 33, 0)')
    grad.addColorStop(0.5, 'rgba(7, 42, 33, 0.72)')
    grad.addColorStop(1, 'rgba(7, 42, 33, 0.96)')
    ctx.fillStyle = grad
    ctx.fillRect(0, CARD_HEIGHT * 0.56, CARD_WIDTH, CARD_HEIGHT * 0.44)

    drawMountainLogo(ctx, 64, CARD_HEIGHT - 220, 74)

    ctx.fillStyle = '#9fe4c4'
    ctx.font = '700 24px "DM Sans", system-ui, sans-serif'
    ctx.fillText(`STAYLOCAL · ${FEEDBACK_BRANDING.instagramHandle}`, 156, CARD_HEIGHT - 190)

    ctx.fillStyle = '#ffffff'
    ctx.font = '700 44px "Playfair Display", Georgia, serif'
    ctx.fillText(title.slice(0, 34), 64, CARD_HEIGHT - 108)

    ctx.fillStyle = 'rgba(255, 255, 255, 0.86)'
    ctx.font = '500 25px "DM Sans", system-ui, sans-serif'
    ctx.fillText(`${tagline}${location ? ` · ${location}` : ''}`.slice(0, 56), 64, CARD_HEIGHT - 64)
  } else if (options.template === 'polaroid-story') {
    ctx.fillStyle = '#fafaf8'
    ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT)

    ctx.strokeStyle = '#eae8e4'
    ctx.lineWidth = 4
    ctx.strokeRect(20, 20, CARD_WIDTH - 40, CARD_HEIGHT - 40)

    drawImageCover(ctx, img, 58, 62, CARD_WIDTH - 116, CARD_HEIGHT - 320)

    drawMountainLogo(ctx, 58, CARD_HEIGHT - 204, 68)

    ctx.fillStyle = '#1a1a1a'
    ctx.font = '700 40px "Playfair Display", Georgia, serif'
    ctx.fillText(title.slice(0, 32), 146, CARD_HEIGHT - 154)

    ctx.fillStyle = '#0d6b50'
    ctx.font = '600 24px "DM Sans", system-ui, sans-serif'
    ctx.fillText(`${tagline}${location ? ` · ${location}` : ''}`.slice(0, 54), 146, CARD_HEIGHT - 114)

    ctx.fillStyle = '#666666'
    ctx.font = '500 21px "DM Sans", system-ui, sans-serif'
    ctx.fillText(`${FEEDBACK_BRANDING.watermarkLine} · ${FEEDBACK_BRANDING.siteLabel}`, 58, CARD_HEIGHT - 56)
  } else {
    // summit-frame
    ctx.fillStyle = '#072a21'
    ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT)

    ctx.save()
    ctx.beginPath()
    ctx.roundRect(44, 44, CARD_WIDTH - 88, CARD_HEIGHT - 230, 28)
    ctx.clip()
    drawImageCover(ctx, img, 44, 44, CARD_WIDTH - 88, CARD_HEIGHT - 230)
    ctx.restore()

    // Top floating StayLocal pill
    ctx.fillStyle = 'rgba(29, 158, 117, 0.94)'
    ctx.beginPath()
    ctx.roundRect(72, 74, 430, 52, 999)
    ctx.fill()
    ctx.fillStyle = '#ffffff'
    ctx.font = '700 21px "DM Sans", system-ui, sans-serif'
    ctx.fillText(`STAYLOCAL · ${FEEDBACK_BRANDING.instagramHandle}`, 102, 107)

    drawMountainLogo(ctx, 44, CARD_HEIGHT - 148, 72)

    ctx.fillStyle = '#ffffff'
    ctx.font = '700 38px "Playfair Display", Georgia, serif'
    ctx.fillText(title.slice(0, 34), 136, CARD_HEIGHT - 102)

    ctx.fillStyle = '#9fe4c4'
    ctx.font = '600 23px "DM Sans", system-ui, sans-serif'
    ctx.fillText(`${tagline}${location ? ` · ${location}` : ''}`.slice(0, 56), 136, CARD_HEIGHT - 64)
  }

  return canvas.toDataURL('image/jpeg', 0.9)
}

export async function readFileAsResizedDataUrl(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file)
  try {
    const img = await loadImage(objectUrl)
    const maxDim = 2000
    const sw = img.naturalWidth || img.width
    const sh = img.naturalHeight || img.height
    const scale = Math.min(1, maxDim / Math.max(sw, sh))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(sw * scale))
    canvas.height = Math.max(1, Math.round(sh * scale))
    const ctx = canvas.getContext('2d')
    if (!ctx) return objectUrl
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', 0.9)
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

export async function dataUrlToJpegFile(dataUrl: string, filename: string): Promise<File> {
  if (dataUrl.startsWith('data:')) {
    const [header, encoded] = dataUrl.split(',', 2)
    const mimeMatch = /^data:([^;]+)/.exec(header || '')
    const mime = mimeMatch?.[1] || 'image/jpeg'
    const binary = encoded && header.includes(';base64')
      ? atob(encoded)
      : decodeURIComponent(encoded || '')
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i)
    }
    return new File([bytes], filename, { type: mime === 'image/jpeg' ? mime : 'image/jpeg' })
  }
  const res = await fetch(dataUrl)
  const blob = await res.blob()
  return new File([blob], filename, { type: blob.type || 'image/jpeg' })
}
