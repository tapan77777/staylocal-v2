import { z } from 'zod'

import { safeImageUrl } from '@/lib/trip-schemas'

export const ACTIVITY_TYPES = [
  'River Rafting',
  'Bungee Jumping',
  'Scuba Diving',
  'Paragliding',
  'Kayaking',
  'Ziplining',
  'Sky Cycling',
  'Giant Swing',
  'Rock Climbing',
  'Other',
] as const

export const THRILL_LEVELS = ['Beginner', 'Moderate', 'High Thrill', 'Extreme'] as const
export const ACTIVITY_SEASONS = ['Winter', 'Spring', 'Summer', 'Monsoon', 'Autumn', 'Year-round'] as const
export const SESSION_STATUSES = ['ACTIVE', 'PAUSED', 'ARCHIVED'] as const

const amount = z.number().int().min(1).max(10_000_000)

const activityMediaSchema = z.strictObject({
  src: safeImageUrl,
  alt: z.string().trim().max(300).default(''),
  caption: z.string().trim().max(300).default(''),
})

export const activityStepSchema = z.strictObject({
  step: z.number().int().min(1).max(20),
  title: z.string().trim().min(1).max(160),
  detail: z.string().trim().min(1).max(2000),
  durationLabel: z.string().trim().max(80).default(''),
})

export const activityOptionSchema = z.strictObject({
  key: z.string().trim().min(1).max(80).regex(/^[a-z0-9-]+$/),
  label: z.string().trim().min(1).max(120),
  summary: z.string().trim().max(400).default(''),
  status: z.enum(['draft', 'published']).default('published'),
  sellingPrice: amount.nullable().default(null),
  priceVerified: z.boolean().default(false),
  inclusions: z.array(z.string().trim().max(300)).max(30).default([]),
}).refine(o => !o.priceVerified || o.sellingPrice !== null, 'A confirmed option needs a selling price.')

export const activitySessionSchema = z.strictObject({
  id: z.string().trim().max(80).default(''),
  key: z.string().trim().min(1).max(80).regex(/^[a-z0-9-]+$/),
  label: z.string().trim().min(1).max(120),
  startTime: z.string().trim().max(20).default(''),
  endTime: z.string().trim().max(20).default(''),
  status: z.enum(SESSION_STATUSES).default('ACTIVE'),
  priceAdult: amount.nullable().default(null),
  maxGuests: z.number().int().min(1).max(100).nullable().default(null),
  notes: z.string().trim().max(400).default(''),
})

export const privatePricingSchema = z.array(
  z.strictObject({
    optionKey: z.string().trim().min(1).max(80).regex(/^[a-z0-9-]+$/),
    operatorNetRate: amount.nullable(),
  }),
).max(20)

const faqItemSchema = z.strictObject({
  q: z.string().trim().min(1).max(500),
  a: z.string().trim().min(1).max(4000),
})

export const activityContentSchema = z.strictObject({
  activityType: z.enum(ACTIVITY_TYPES),
  region: z.string().trim().min(1).max(120),
  hubLocation: z.string().trim().min(1).max(200),
  reportingPoint: z.string().trim().max(300).default(''),
  reportingWindow: z.string().trim().max(120).default(''),
  durationMinutes: z.number().int().min(5).max(1440),
  durationLabel: z.string().trim().min(1).max(120),
  thrillLevel: z.enum(THRILL_LEVELS),
  minAge: z.number().int().min(4).max(80).nullable().default(null),
  maxAge: z.number().int().min(10).max(90).nullable().default(null),
  minWeightKg: z.number().int().min(15).max(200).nullable().default(null),
  maxWeightKg: z.number().int().min(20).max(250).nullable().default(null),
  seasons: z.array(z.enum(ACTIVITY_SEASONS)).max(6).default([]),
  description: z.string().trim().min(1).max(10_000),
  suitability: z.string().trim().max(2000).default(''),
  safetyCertification: z.string().trim().max(1000).default(''),
  medicalRestrictions: z.array(z.string().trim().max(300)).max(30).default([]),
  highlights: z.array(z.string().trim().max(300)).max(20).default([]),
  steps: z.array(activityStepSchema).max(15).default([]),
  inclusions: z.array(z.string().trim().max(300)).max(30).default([]),
  exclusions: z.array(z.string().trim().max(300)).max(30).default([]),
  whatToCarry: z.array(z.string().trim().max(300)).max(30).default([]),
  hero: activityMediaSchema,
  gallery: z.array(activityMediaSchema).max(40).default([]),
  pricingOptions: z.array(activityOptionSchema).max(20).default([]),
  faqs: z.array(faqItemSchema).max(30).default([]),
  enquiryOnly: z.boolean().default(false),
  previewOnly: z.boolean().default(false),
  seo: z.strictObject({
    title: z.string().trim().max(160).default(''),
    description: z.string().trim().max(320).default(''),
    socialImage: safeImageUrl.default(''),
  }).default({ title: '', description: '', socialImage: '' }),
}).refine(
  c => c.minAge === null || c.maxAge === null || c.maxAge >= c.minAge,
  'Maximum age cannot be lower than minimum age.',
).refine(
  c => c.minWeightKg === null || c.maxWeightKg === null || c.maxWeightKg >= c.minWeightKg,
  'Maximum weight cannot be lower than minimum weight.',
)

export const activityWriteSchema = z.strictObject({
  title: z.string().trim().min(1).max(200),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80),
  summary: z.string().trim().max(1000),
  destination: z.string().trim().max(300),
  startingPrice: amount.nullable(),
  status: z.enum(['draft', 'published']),
  content: activityContentSchema,
  privatePricing: privatePricingSchema.default([]),
  sessions: z.array(activitySessionSchema).max(40).default([]),
  expectedUpdatedAt: z.iso.datetime().optional(),
  publishConfirmed: z.boolean().default(false),
}).superRefine((a, ctx) => {
  const options = a.content.pricingOptions
  if (new Set(options.map(o => o.key)).size !== options.length) {
    ctx.addIssue({ code: 'custom', message: 'Activity option keys must be unique.' })
  }
  if (new Set(a.sessions.map(s => s.key)).size !== a.sessions.length) {
    ctx.addIssue({ code: 'custom', message: 'Activity session keys must be unique.' })
  }
  const ids = a.sessions.flatMap(s => (s.id ? [s.id] : []))
  if (new Set(ids).size !== ids.length) {
    ctx.addIssue({ code: 'custom', message: 'Activity session IDs must be unique.' })
  }
  if (
    new Set(a.privatePricing.map(p => p.optionKey)).size !== a.privatePricing.length ||
    a.privatePricing.some(p => !options.some(o => o.key === p.optionKey))
  ) {
    ctx.addIssue({ code: 'custom', message: 'Private operator costs must refer to unique existing activity options.' })
  }
}).refine(
  a => !a.content.enquiryOnly || a.startingPrice === null,
  'Leave the starting price empty for an enquiry-only activity.',
)

export type ActivityType = (typeof ACTIVITY_TYPES)[number]
export type ThrillLevel = (typeof THRILL_LEVELS)[number]
export type ActivitySession = z.infer<typeof activitySessionSchema>
export type ActivityOption = z.infer<typeof activityOptionSchema> & { packageId?: number | null }
export type ActivityContent = z.infer<typeof activityContentSchema>
export type PrivateActivityPricing = z.infer<typeof privatePricingSchema>
export type ActivityWrite = z.infer<typeof activityWriteSchema>

export interface ActivityRecord {
  id: number
  packageId: number
  title: string
  slug: string
  summary: string
  destination: string
  startingPrice: number | null
  status: string
  updatedAt: string
  content: ActivityContent
  sessions: ActivitySession[]
  options: ActivityOption[]
}

export interface AdminActivityRecord extends ActivityRecord {
  privatePricing: PrivateActivityPricing
}

export interface ActivityFilters {
  q?: string
  type?: string
  location?: string
  thrill?: string
  duration?: string
  price?: string
}

export function formatDurationMinutes(minutes: number): string {
  if (minutes < 60) return `~${minutes} mins`
  const hrs = Math.floor(minutes / 60)
  const mins = minutes % 60
  return mins > 0 ? `~${hrs}h ${mins}m` : `~${hrs} ${hrs === 1 ? 'hr' : 'hrs'}`
}

export function formatEligibilityRange(min: number | null, max: number | null, unit: string): string {
  if (min !== null && max !== null) return `${min}–${max} ${unit}`
  if (min !== null) return `${min}+ ${unit}`
  if (max !== null) return `Up to ${max} ${unit}`
  return 'Confirm with operator'
}

export function sessionIsBookable(session: ActivitySession): boolean {
  return session.status === 'ACTIVE'
}

export function filterActivities(activities: ActivityRecord[], filters: ActivityFilters): ActivityRecord[] {
  const query = filters.q?.trim().toLowerCase() ?? ''
  return activities.filter(a => {
    const c = a.content
    if (query) {
      const hay = `${a.title} ${a.summary} ${a.destination} ${c.activityType} ${c.region} ${c.hubLocation}`.toLowerCase()
      if (!hay.includes(query)) return false
    }
    if (filters.type && c.activityType !== filters.type) return false
    if (filters.location && c.region !== filters.location) return false
    if (filters.thrill && c.thrillLevel !== filters.thrill) return false
    if (filters.duration) {
      if (filters.duration === 'short' && c.durationMinutes > 60) return false
      if (filters.duration === 'medium' && (c.durationMinutes <= 60 || c.durationMinutes > 180)) return false
      if (filters.duration === 'long' && c.durationMinutes <= 180) return false
    }
    if (filters.price && a.startingPrice !== null) {
      if (filters.price === 'under-2500' && a.startingPrice >= 2500) return false
      if (filters.price === '2500-5000' && (a.startingPrice < 2500 || a.startingPrice > 5000)) return false
      if (filters.price === 'over-5000' && a.startingPrice <= 5000) return false
    } else if (filters.price && a.startingPrice === null) {
      return false
    }
    return true
  })
}

export function confirmedActivityOptionPrice(option: ActivityOption, enquiryOnly = false): number | null {
  return !enquiryOnly && option.status === 'published' && option.priceVerified && option.sellingPrice !== null
    ? option.sellingPrice
    : null
}

export function activityOptionPackageSlug(key: string): string {
  return `activity-option-${key}`
}

export function activityPublicationProblems(a: ActivityWrite): string[] {
  const c = a.content
  const problems: string[] = []
  if (c.previewOnly) problems.push('Preview-only fixtures cannot be published.')
  if (!a.summary || !a.destination || !c.region || !c.hubLocation || !c.description) {
    problems.push('Complete the summary, destination, region, hub location and description.')
  }
  if (
    !c.enquiryOnly &&
    !(c.pricingOptions.length
      ? c.pricingOptions.some(o => o.status === 'published' && o.priceVerified && o.sellingPrice !== null)
      : a.startingPrice)
  ) {
    problems.push('Enter an INR per-person starting price, confirm a published option price, or select enquiry-only.')
  }
  if (c.enquiryOnly && a.startingPrice !== null) {
    problems.push('Leave the starting price empty for an enquiry-only activity.')
  }
  if (!c.hero.src || !c.hero.alt) {
    problems.push('Supply a hero photograph and descriptive alt text.')
  }
  if (!c.safetyCertification || !c.inclusions.length) {
    problems.push('Document operator safety certification and inclusions before publishing.')
  }
  if (c.gallery.some(m => !m.src || !m.alt)) {
    problems.push('Every supplied gallery photo needs a URL and descriptive alt text.')
  }
  if (c.faqs.some(f => !f.q || !f.a)) {
    problems.push('Complete or remove unfinished FAQs.')
  }
  return problems
}

const storedActivitySchema = z.strictObject({
  storageVersion: z.literal(1),
  content: activityContentSchema,
  privatePricing: privatePricingSchema,
})

export function decodeActivityConfig(raw: unknown): {
  content: ActivityContent
  privatePricing: PrivateActivityPricing
} {
  if (raw && typeof raw === 'object' && 'storageVersion' in raw) {
    const stored = storedActivitySchema.parse(raw)
    return { content: stored.content, privatePricing: stored.privatePricing }
  }
  return { content: activityContentSchema.parse(raw), privatePricing: [] }
}

export function emptyActivity(): ActivityWrite {
  return {
    title: '',
    slug: '',
    summary: '',
    destination: '',
    startingPrice: null,
    status: 'draft',
    privatePricing: [],
    sessions: [],
    publishConfirmed: false,
    content: {
      activityType: 'River Rafting',
      region: '',
      hubLocation: '',
      reportingPoint: '',
      reportingWindow: '',
      durationMinutes: 60,
      durationLabel: '~1 hour',
      thrillLevel: 'Moderate',
      minAge: null,
      maxAge: null,
      minWeightKg: null,
      maxWeightKg: null,
      seasons: [],
      description: '',
      suitability: '',
      safetyCertification: '',
      medicalRestrictions: [],
      highlights: [],
      steps: [],
      inclusions: [],
      exclusions: [],
      whatToCarry: [],
      hero: { src: '', alt: '', caption: '' },
      gallery: [],
      pricingOptions: [],
      faqs: [],
      enquiryOnly: false,
      previewOnly: false,
      seo: { title: '', description: '', socialImage: '' },
    },
  }
}
