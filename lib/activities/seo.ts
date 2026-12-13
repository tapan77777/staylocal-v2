import type { Metadata } from 'next'

import { brand } from '@/lib/config'
import type { ActivityRecord } from './schema'

export function activityMetadata(activity: ActivityRecord): Metadata {
  const c = activity.content
  const title = c.seo.title || `${activity.title} — ${c.activityType} in ${c.region}`
  const description = c.seo.description || activity.summary
  const image = c.seo.socialImage || c.hero.src
  const url = `${brand.siteUrl}/adventures/${activity.slug}`

  return {
    title,
    description,
    alternates: { canonical: url },
    robots: { index: !c.previewOnly, follow: true },
    openGraph: {
      title,
      description,
      url,
      type: 'website',
      locale: 'en_IN',
      images: image ? [{ url: image, alt: c.hero.alt }] : [],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: image ? [image] : [],
    },
  }
}

export function activityStructuredData(activity: ActivityRecord) {
  const url = `${brand.siteUrl}/adventures/${activity.slug}`
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: brand.siteUrl },
          { '@type': 'ListItem', position: 2, name: 'Adventures', item: `${brand.siteUrl}/adventures` },
          { '@type': 'ListItem', position: 3, name: activity.title, item: url },
        ],
      },
      {
        '@type': 'TouristAttraction',
        '@id': `${url}#activity`,
        name: activity.title,
        description: activity.summary,
        url,
        image: activity.content.hero.src,
        touristType: activity.content.activityType,
        provider: { '@type': 'Organization', name: brand.name, url: brand.siteUrl },
        ...(!activity.content.enquiryOnly && activity.startingPrice !== null
          ? {
              offers: {
                '@type': 'Offer',
                url,
                price: activity.startingPrice,
                priceCurrency: 'INR',
                description: 'Independent session price per person; confirmed on booking.',
              },
            }
          : {}),
      },
    ],
  }
}

export function safeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c')
}
