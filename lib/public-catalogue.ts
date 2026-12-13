import { cache } from 'react'

import { getClassifications, getPublishedTreks } from '@/lib/treks/store'
import { getPublishedActivities } from '@/lib/activities/store'
import { prisma } from '@/lib/prisma'
import { loadUniversal } from '@/lib/universal-store'
import { publicTripSummary } from '@/lib/public-trip-summary'

export const getPublicCatalogue = cache(async () => {
  const trips = await prisma.trip.findMany({
    where: { status: 'published' },
    orderBy: { createdAt: 'desc' },
    include: { packages: { where: { status: 'published' }, orderBy: { sortOrder: 'asc' } } },
  })
  const kinds = new Map((await getClassifications(trips.map(t => t.id))).map(c => [c.tripId, c.kind]))
  const hasTrek = [...kinds.values()].includes('TREK')
  const hasActivity = [...kinds.values()].includes('ACTIVITY')
  const treks = hasTrek
    ? new Map((await getPublishedTreks()).filter(t => !t.content.fixture).map(t => [t.id, t]))
    : new Map()
  const activities = hasActivity
    ? new Map((await getPublishedActivities()).filter(a => !a.content.previewOnly).map(a => [a.id, a]))
    : new Map()

  return Promise.all(
    trips
      .filter(t => {
        const kind = kinds.get(t.id)
        if (kind === 'TREK') return treks.has(t.id)
        if (kind === 'ACTIVITY') return activities.has(t.id)
        return true
      })
      .map(async trip => {
        const summary = publicTripSummary(trip, await loadUniversal(trip))
        const kind = kinds.get(trip.id) ?? null
        const trek = treks.get(trip.id)
        const activity = activities.get(trip.id)
        if (trek) {
          summary.price = trek.startingPrice ?? trip.price
          summary.priceOnRequest = trek.startingPrice === null
        }
        if (activity) {
          summary.price = activity.startingPrice ?? trip.price
          summary.priceOnRequest = activity.startingPrice === null
        }
        const publicPath =
          kind === 'TREK'
            ? `/treks/${trip.slug}`
            : kind === 'ACTIVITY'
              ? `/adventures/${trip.slug}`
              : `/trip/${trip.slug}`
        const enquiryOnly = trek?.content.enquiryOnly || activity?.content.enquiryOnly
        return {
          productKind: kind,
          publicPath,
          ...(enquiryOnly ? { enquiryOnly: true } : {}),
          id: trip.id,
          slug: trip.slug,
          title: trip.title,
          subtitle: trip.subtitle,
          location: trip.location,
          category: trip.category,
          difficulty: trip.difficulty,
          image: trip.image,
          gallery: trip.gallery,
          route: trip.route,
          status: trip.status,
          highlights: trip.highlights,
          itinerary: trip.itinerary,
          ...summary,
        }
      }),
  )
})
