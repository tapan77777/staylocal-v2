import { createHash } from 'node:crypto'

export interface CloudinaryConfig {
  cloudName: string
  apiKey: string
  apiSecret: string
}

export interface CloudinaryUploadResult {
  url: string
  publicId: string
}

export function resolveCloudinaryConfig(
  env: Record<string, string | undefined> = process.env,
): CloudinaryConfig | null {
  const rawUrl = env.CLOUDINARY_URL?.trim()
  if (rawUrl) {
    try {
      const parsed = new URL(rawUrl)
      if (parsed.protocol === 'cloudinary:' && parsed.hostname && parsed.username && parsed.password) {
        return {
          cloudName: parsed.hostname,
          apiKey: decodeURIComponent(parsed.username),
          apiSecret: decodeURIComponent(parsed.password),
        }
      }
    } catch {
      // Fall through to individual env vars
    }
  }

  const cloudName = env.CLOUDINARY_CLOUD_NAME?.trim()
  const apiKey = env.CLOUDINARY_API_KEY?.trim()
  const apiSecret = env.CLOUDINARY_API_SECRET?.trim()
  if (!cloudName || !apiKey || !apiSecret) return null

  return { cloudName, apiKey, apiSecret }
}

export function isAllowedCloudinaryUrl(
  url: string,
  env: Record<string, string | undefined> = process.env,
): boolean {
  try {
    const parsed = new URL(url)
    if (parsed.protocol !== 'https:' || parsed.hostname !== 'res.cloudinary.com') return false
    const cfg = resolveCloudinaryConfig(env)
    if (!cfg) return true
    return parsed.pathname.startsWith(`/${cfg.cloudName}/`)
  } catch {
    return false
  }
}

export function signCloudinaryParams(
  params: Record<string, string>,
  apiSecret: string,
): string {
  const serialized = Object.keys(params)
    .sort()
    .map(k => `${k}=${params[k]}`)
    .join('&')
  return createHash('sha1').update(`${serialized}${apiSecret}`).digest('hex')
}

export async function uploadKeepsakeToCloudinary(
  imageBuffer: Buffer,
  folder = 'staylocal/feedback',
  env: Record<string, string | undefined> = process.env,
): Promise<CloudinaryUploadResult> {
  const cfg = resolveCloudinaryConfig(env)
  if (!cfg) {
    throw new Error(
      'Cloudinary storage is not configured yet (set CLOUDINARY_URL or CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET).',
    )
  }

  const timestamp = String(Math.floor(Date.now() / 1000))
  const paramsToSign = { folder, timestamp }
  const signature = signCloudinaryParams(paramsToSign, cfg.apiSecret)

  const form = new FormData()
  form.append(
    'file',
    new Blob([new Uint8Array(imageBuffer)], { type: 'image/webp' }),
    `staylocal-keepsake-${timestamp}.webp`,
  )
  form.append('api_key', cfg.apiKey)
  form.append('timestamp', timestamp)
  form.append('folder', folder)
  form.append('signature', signature)

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cfg.cloudName)}/image/upload`
  const response = await fetch(endpoint, { method: 'POST', body: form })
  const payload = (await response.json().catch(() => null)) as
    | { secure_url?: string; public_id?: string; error?: { message?: string } }
    | null

  if (!response.ok || !payload?.secure_url || !payload?.public_id) {
    const msg = payload?.error?.message || `Cloudinary upload failed (${response.status}).`
    throw new Error(msg)
  }

  return {
    url: payload.secure_url,
    publicId: payload.public_id,
  }
}

export async function deleteCloudinaryAssets(
  publicIds: string[],
  env: Record<string, string | undefined> = process.env,
): Promise<void> {
  const uniqueIds = Array.from(new Set(publicIds.map(id => id.trim()).filter(Boolean)))
  if (uniqueIds.length === 0) return

  const cfg = resolveCloudinaryConfig(env)
  if (!cfg) return

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cfg.cloudName)}/image/destroy`
  await Promise.allSettled(
    uniqueIds.map(async publicId => {
      const timestamp = String(Math.floor(Date.now() / 1000))
      const signature = signCloudinaryParams({ public_id: publicId, timestamp }, cfg.apiSecret)
      const form = new FormData()
      form.append('public_id', publicId)
      form.append('api_key', cfg.apiKey)
      form.append('timestamp', timestamp)
      form.append('signature', signature)
      await fetch(endpoint, { method: 'POST', body: form })
    }),
  )
}
