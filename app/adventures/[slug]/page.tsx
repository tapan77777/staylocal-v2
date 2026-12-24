import { notFound } from 'next/navigation'

import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import ActivityDetail from '@/components/activities/ActivityDetail'
import TripReviewsShowcase from '@/components/feedback/TripReviewsShowcase'
import { activityMetadata } from '@/lib/activities/seo'
import { getPublishedActivities, getPublishedActivity } from '@/lib/activities/store'

export const dynamic = 'force-dynamic'

type Props = {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ option?: string; session?: string }>
}

export async function generateMetadata({ params }: Props) {
  const activity = await getPublishedActivity((await params).slug)
  return activity
    ? activityMetadata(activity)
    : { title: 'Activity not found', robots: { index: false, follow: false } }
}

export default async function AdventureDetailPage({ params, searchParams }: Props) {
  const activity = await getPublishedActivity((await params).slug)
  if (!activity) return notFound()

  const related = (await getPublishedActivities())
    .filter(item => item.id !== activity.id)
    .slice(0, 2)
  const { option, session } = await searchParams

  return (
    <>
      <Navbar />
      <main id="main-content">
        <ActivityDetail
          activity={activity}
          related={related}
          initialOption={typeof option === 'string' ? option : undefined}
          initialSession={typeof session === 'string' ? session : undefined}
        />
        <TripReviewsShowcase tripId={activity.id} />
      </main>
      <Footer />
    </>
  )
}
