export type FeedbackTemplateKey = 'emerald-stamp' | 'polaroid-story' | 'summit-frame'

export type DemoProductKind = 'ADVENTURE' | 'TREK' | 'TOUR'
export type DemoInviteState = 'valid' | 'used' | 'expired'

export interface FeedbackInviteContext {
  productKind: DemoProductKind
  productLabel: string
  tripTitle: string
  location: string
  customerFirstName: string
  completedDateLabel: string
  samplePhotoSrc?: string
}

export interface TemporaryTemplateOption {
  key: FeedbackTemplateKey
  label: string
  description: string
}

// Temporary local templates aligned with StayLocal theme (final handles/assets wired later).
export const TEMPORARY_TEMPLATES: TemporaryTemplateOption[] = [
  {
    key: 'emerald-stamp',
    label: 'Emerald Stamp',
    description: 'Deep forest footer badge with StayLocal mark & trip tagline',
  },
  {
    key: 'polaroid-story',
    label: 'Polaroid Story',
    description: 'Warm ivory collector border with editorial serif caption',
  },
  {
    key: 'summit-frame',
    label: 'Summit Frame',
    description: 'Forest green frame with top keepsake pill & crisp watermark',
  },
]

export const TEMPORARY_TAGLINES: string[] = [
  'Beyond the Ordinary',
  'Thoughtfully Planned. Unforgettably Lived.',
  'Every Mile Remembered',
]

export const DEMO_INVITES: Record<DemoProductKind, FeedbackInviteContext> = {
  ADVENTURE: {
    productKind: 'ADVENTURE',
    productLabel: 'Completed Adventure',
    tripTitle: 'White Water Rafting',
    location: 'Rishikesh, Uttarakhand',
    customerFirstName: 'Aarav',
    completedDateLabel: 'Completed 13 Dec 2026',
    samplePhotoSrc: '/images/mountain-trail.jpg',
  },
  TREK: {
    productKind: 'TREK',
    productLabel: 'Completed Trek',
    tripTitle: 'Kedarkantha Winter Trek',
    location: 'Sankri, Uttarakhand',
    customerFirstName: 'Priya',
    completedDateLabel: 'Completed 10 Dec 2026',
    samplePhotoSrc: '/images/himalayan-peaks.jpg',
  },
  TOUR: {
    productKind: 'TOUR',
    productLabel: 'Completed Tour',
    tripTitle: 'Andaman Island Hopping',
    location: 'Havelock & Neil, Andaman',
    customerFirstName: 'Rohan',
    completedDateLabel: 'Completed 08 Dec 2026',
    samplePhotoSrc: '/images/island-shore.jpg',
  },
}

export interface KeepsakePhotoItem {
  id: string
  name: string
  sourceUrl: string
  renderedUrl: string | null
}
