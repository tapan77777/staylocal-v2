import { brand } from '@/lib/config'

export const FEEDBACK_BRANDING = {
  brandName: brand.name,
  instagramHandle: '@stay_local_now',
  instagramUrl: 'https://www.instagram.com/stay_local_now',
  siteUrl: brand.siteUrl,
  siteLabel: brand.siteUrl.replace(/^https?:\/\//, ''),
  watermarkLine: 'StayLocal · @stay_local_now',
} as const
