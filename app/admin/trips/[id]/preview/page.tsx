import { notFound } from 'next/navigation'

import { requireAdmin } from '@/lib/requireAdmin'
import { positiveId } from '@/lib/admin-errors'
import { readAdminTrek } from '@/lib/treks/store'
import { readAdminActivity } from '@/lib/activities/store'
import TrekCard from '@/components/treks/TrekCard'
import TrekDetail from '@/components/treks/TrekDetail'
import ActivityCard from '@/components/activities/ActivityCard'
import ActivityDetail from '@/components/activities/ActivityDetail'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Private package preview', robots: { index: false, follow: false } }

export default async function PackagePreview({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin()
  const id = positiveId((await params).id)

  const trek = id ? await readAdminTrek(id) : null
  if (trek) {
    return (
      <>
        <section aria-label="Listing card preview" style={{ maxWidth: 850, margin: '0 auto 30px' }}>
          <TrekCard trek={trek} />
        </section>
        <TrekDetail trek={trek} preview />
      </>
    )
  }

  const activity = id ? await readAdminActivity(id) : null
  if (activity) {
    return (
      <>
        <section aria-label="Listing card preview" style={{ maxWidth: 420, margin: '0 auto 30px' }}>
          <ActivityCard activity={activity} />
        </section>
        <ActivityDetail activity={{ ...activity, content: { ...activity.content, previewOnly: true } }} />
      </>
    )
  }

  return notFound()
}
