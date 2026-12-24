import { z } from 'zod'

export const COMMUNICATION_VALUES = [
  'Very clear & helpful',
  'Good overall',
  'Could be clearer',
] as const

export const RECOMMEND_VALUES = [
  'Yes, definitely',
  'Maybe',
  'Not really',
] as const

export const TEMPLATE_KEYS = [
  'emerald-stamp',
  'polaroid-story',
  'summit-frame',
] as const

export const communicationRatingSchema = z.union([
  z.enum(COMMUNICATION_VALUES),
  z.string().trim().regex(/^[1-5]\/5$/, 'Please rate pre-trip booking & WhatsApp support (1–5 stars).'),
])

export const uploadedPhotoSchema = z.strictObject({
  cloudinaryUrl: z.string().url().max(500),
  cloudinaryPublicId: z.string().trim().min(1).max(240),
  templateKey: z.enum(TEMPLATE_KEYS),
  tagline: z.string().trim().max(120).default(''),
})

export const submitFeedbackSchema = z.strictObject({
  token: z.string().trim().min(16).max(128),
  overallRating: z.number().int().min(1).max(5),
  guideRating: z.number().int().min(1).max(5),
  safetyRating: z.number().int().min(1).max(5),
  pacingRating: z.number().int().min(1).max(5),
  communication: communicationRatingSchema,
  highlight: z.string().trim().max(150).default(''),
  comment: z
    .string()
    .trim()
    .max(2000, 'Please keep your review under 2,000 characters.')
    .default(''),
  recommend: z.enum(RECOMMEND_VALUES),
  consentPublishReview: z.boolean().default(false),
  consentFeaturePhotos: z.boolean().default(false),
  photos: z.array(uploadedPhotoSchema).max(4).default([]),
})

export const attachKeepsakesSchema = z.strictObject({
  token: z.string().trim().min(16).max(128),
  consentFeaturePhotos: z.boolean().default(false),
  photos: z.array(uploadedPhotoSchema).min(1).max(4),
})

export const completeBookingSchema = z.strictObject({
  email: z.string().trim().email('Please enter a valid customer email address.').optional(),
  deliveryMode: z.enum(['auto', 'whatsapp']).default('auto'),
  resend: z.boolean().optional(),
})

export const adminFeedbackPatchSchema = z.strictObject({
  status: z.enum(['active', 'hidden']).optional(),
  photoId: z.string().trim().min(1).max(80).optional(),
  showcased: z.boolean().optional(),
}).refine(
  v => v.status !== undefined || (v.photoId !== undefined && v.showcased !== undefined),
  { message: 'Provide status or photoId + showcased.' },
)

export type SubmitFeedbackInput = z.infer<typeof submitFeedbackSchema>
export type AttachKeepsakesInput = z.infer<typeof attachKeepsakesSchema>
