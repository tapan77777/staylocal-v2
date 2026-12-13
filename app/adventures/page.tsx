import ActivityListing from '@/components/activities/ActivityListing'
import { discoveryMetadata } from '@/lib/discovery-metadata'
import type { ActivityFilters } from '@/lib/activities/schema'
import { getPublishedActivities } from '@/lib/activities/store'

export const dynamic = 'force-dynamic'

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

const baseMetadata = discoveryMetadata(
  'Adventure activities across India — Rafting, Bungee, Scuba, Paragliding & Ziplining',
  'Book standalone adventure activities across India independently with StayLocal — no trek or tour package required.',
  '/adventures',
  '/images/mountain-trail.jpg',
)

export async function generateMetadata({ searchParams }: Props) {
  const params = await searchParams
  const hasFilter = ['q', 'type', 'location', 'thrill', 'duration', 'price'].some(k => Boolean(params[k]))
  return {
    ...baseMetadata,
    robots: { index: !hasFilter, follow: true },
  }
}

export default async function AdventuresPage({ searchParams }: Props) {
  const params = await searchParams
  const filters = Object.fromEntries(
    ['q', 'type', 'location', 'thrill', 'duration', 'price'].map(k => [
      k,
      typeof params[k] === 'string' ? params[k] : '',
    ]),
  ) as ActivityFilters

  return <ActivityListing activities={await getPublishedActivities()} filters={filters} />
}
