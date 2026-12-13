import Link from 'next/link'

import { formatInr } from '@/lib/pricing'
import type { ActivityRecord } from '@/lib/activities/schema'
import TrekPhoto from '@/components/treks/TrekPhoto'
import a from './Activities.module.css'

const THRILL_STYLE: Record<string, { bg: string; fg: string }> = {
  Beginner: { bg: '#E8F5F0', fg: '#0d6b50' },
  Moderate: { bg: '#FEF3C7', fg: '#92400E' },
  'High Thrill': { bg: '#FFEDD5', fg: '#9A3412' },
  Extreme: { bg: '#FEE2E2', fg: '#991B1B' },
}

interface ActivityCardProps {
  activity: ActivityRecord
}

export default function ActivityCard({ activity }: ActivityCardProps) {
  const c = activity.content
  const badge = THRILL_STYLE[c.thrillLevel] ?? { bg: '#E8F5F0', fg: '#0d6b50' }

  return (
    <article className={a.card}>
      <Link href={`/adventures/${activity.slug}`} className={a.cardMedia} tabIndex={-1} aria-hidden="true">
        <TrekPhoto
          photo={c.hero}
          sizes="(max-width: 640px) 120px, (max-width: 960px) 50vw, 33vw"
          cardImg
        />
      </Link>

      <div className={a.cardBody}>
        <p className={a.cardLocation}>
          {activity.destination || c.region}
          {c.previewOnly ? ' · Preview' : ''}
        </p>

        <h3 className={a.cardTitle}>
          <Link href={`/adventures/${activity.slug}`}>{activity.title}</Link>
        </h3>

        <p className={a.cardMeta}>
          {c.durationLabel}
          {c.minAge !== null ? ` · ${c.minAge}+ yrs` : ''}
        </p>

        <span
          className={a.thrillBadge}
          style={{ background: badge.bg, color: badge.fg }}
        >
          {c.thrillLevel === 'Beginner' ? 'Beginner Friendly' : c.thrillLevel}
        </span>

        <div className={a.cardFoot}>
          {c.enquiryOnly || activity.startingPrice === null ? (
            <p className={a.priceLabel}>Enquire for price</p>
          ) : (
            <p className={a.priceLabel}>
              <span>From </span>
              {formatInr(activity.startingPrice)}
            </p>
          )}
          <Link
            href={`/adventures/${activity.slug}`}
            className={a.arrowBtn}
            aria-label={`View ${activity.title}`}
          >
            →
          </Link>
        </div>
      </div>
    </article>
  )
}
