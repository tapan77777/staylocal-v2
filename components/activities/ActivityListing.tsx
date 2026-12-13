import Link from 'next/link'

import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import TrekPhoto from '@/components/treks/TrekPhoto'
import {
  filterActivities,
  type ActivityFilters,
  type ActivityRecord,
  type ActivityType,
} from '@/lib/activities/schema'
import { waLink } from '@/lib/config'
import ActivityCard from './ActivityCard'
import a from './Activities.module.css'

interface ActivityListingProps {
  activities: ActivityRecord[]
  filters?: ActivityFilters
}

const HERO_CATEGORIES: Array<{
  type: ActivityType
  label: string
  src: string
  alt: string
}> = [
  { type: 'River Rafting', label: 'Rafting', src: '/images/mountain-trail.jpg', alt: 'River valley rapids in Uttarakhand' },
  { type: 'Bungee Jumping', label: 'Bungee', src: '/images/himalayan-peaks.jpg', alt: 'High Himalayan gorge backdrop' },
  { type: 'Scuba Diving', label: 'Scuba Diving', src: '/images/island-shore.jpg', alt: 'Clear Andaman coral bay' },
  { type: 'Paragliding', label: 'Paragliding', src: '/images/himalayan-peaks.jpg', alt: 'Dhauladhar mountain skies' },
  { type: 'Kayaking', label: 'Kayaking', src: '/images/island-shore.jpg', alt: 'Calm island waters for kayaking' },
  { type: 'Ziplining', label: 'Ziplining', src: '/images/mountain-trail.jpg', alt: 'Forested canyon zipline valley' },
]

function CategoryIcon({ type }: { type: ActivityType }) {
  switch (type) {
    case 'River Rafting':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M2 16c2 0 2-2 4-2s2 2 4 2 2-2 4-2 2 2 4 2 2-2 4-2" />
          <path d="M5 12 8 6h8l3 6" />
        </svg>
      )
    case 'Bungee Jumping':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M12 3v9" />
          <circle cx="12" cy="16" r="3" />
          <path d="m7 21 5-3 5 3" />
        </svg>
      )
    case 'Scuba Diving':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <rect x="4" y="8" width="14" height="7" rx="3" />
          <path d="M18 11h2a2 2 0 0 1 2 2v4" />
        </svg>
      )
    case 'Paragliding':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M3 10a9 9 0 0 1 18 0Z" />
          <path d="m5 10 7 9 7-9" />
        </svg>
      )
    case 'Kayaking':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M3 14c5 3 13 3 18 0" />
          <path d="m7 5 10 14" />
        </svg>
      )
    default:
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M3 6 21 12" />
          <circle cx="12" cy="14" r="2" />
          <path d="M12 9v3" />
        </svg>
      )
  }
}

export default function ActivityListing({ activities, filters = {} }: ActivityListingProps) {
  const visible = filterActivities(activities, filters)
  const types = [...new Set(activities.map(item => item.content.activityType))].sort()
  const locations = [...new Set(activities.map(item => item.content.region))].sort()
  const thrills = [...new Set(activities.map(item => item.content.thrillLevel))]
  const active = Object.values(filters).some(Boolean)

  return (
    <>
      <Navbar />
      <main id="main-content" className={a.page}>
        {/* ── Panel 1: Hero + Search Bar ─────────────────── */}
        <section className={a.hero}>
          <TrekPhoto
            photo={{
              src: '/images/mountain-trail.jpg',
              alt: 'Himalayan valleys and rivers for outdoor adventures',
              caption: '',
            }}
            eager
            kenburns
          />
          <div className={a.heroShade} />
          <div className={a.heroInner}>
            <div className={a.heroCopy}>
              <p className={a.heroEyebrow}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="m8 3 4 8 5-5 5 15H2L8 3z" />
                </svg>
                StayLocal Adventures
              </p>
              <h1>Life begins beyond your comfort zone.</h1>
              <p className={a.heroSub}>
                Raft, dive, fly, climb or simply try something new. Standalone adventure experiences with trusted local operators — no full tour required.
              </p>

              <form action="/adventures#adventure-collection" method="get" className={a.searchBar} role="search" aria-label="Search adventures">
                <span className={a.searchIcon} aria-hidden>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 21s6-5.2 6-11a6 6 0 1 0-12 0c0 5.8 6 11 6 11Z" />
                    <circle cx="12" cy="10" r="2" />
                  </svg>
                </span>
                <input
                  type="search"
                  name="q"
                  defaultValue={filters.q || ''}
                  placeholder="Search adventures, e.g. Rafting in Rishikesh"
                  aria-label="Search adventures"
                />
                <button type="submit" className={a.searchBtn} aria-label="Search adventures">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <circle cx="11" cy="11" r="7" />
                    <path d="m20 20-3.5-3.5" />
                  </svg>
                </button>
              </form>
            </div>
          </div>
        </section>

        {/* ── Panel 1: Category Photo Strip ──────────────── */}
        <section className={a.categorySection} aria-labelledby="adventure-categories-heading">
          <h2 id="adventure-categories-heading" className={a.categoryHeading}>
            What&apos;s your kind of adventure?
          </h2>
          <div className={a.categoryGrid}>
            {HERO_CATEGORIES.map(cat => {
              const selected = filters.type === cat.type
              return (
                <Link
                  key={cat.type}
                  href={selected ? '/adventures#adventure-collection' : `/adventures?type=${encodeURIComponent(cat.type)}#adventure-collection`}
                  className={`${a.categoryTile} ${selected ? a.categoryTileActive : ''}`}
                >
                  <TrekPhoto photo={{ src: cat.src, alt: cat.alt, caption: '' }} sizes="(max-width: 640px) 130px, 200px" cardImg />
                  <div className={a.categoryShade} />
                  <div className={a.categoryLabel}>
                    <CategoryIcon type={cat.type} />
                    <span>{cat.label}</span>
                  </div>
                </Link>
              )
            })}
          </div>
        </section>

        {/* ── Panel 2 & 4: Filters + Activity Grid ───────── */}
        <section id="adventure-collection" className={a.listingSection}>
          <div className={a.listingHead}>
            <div>
              <p className={a.eyebrow}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="m8 3 4 8 5-5 5 15H2L8 3z" />
                </svg>
                Adventures
              </p>
              <h2>Explore Adventure Activities</h2>
              <p className={a.listingSub}>
                Thrilling experiences, trusted operators and unforgettable memories.
              </p>
            </div>
            <span className={a.standalonePill}>Bookable on its own · No tour needed</span>
          </div>

          {activities.some(item => item.content.previewOnly) && (
            <p className={a.previewNotice}>
              FRONTEND UI PREVIEW · Sample adventure activities shown for visual and flow review before database &amp; admin integration.
            </p>
          )}

          {/* Desktop 5-pill filter row */}
          {activities.length > 0 && (
            <>
              <form action="/adventures#adventure-collection" method="get" className={a.desktopFilters} aria-label="Filter adventure activities">
                {filters.q && <input type="hidden" name="q" value={filters.q} />}
                <select name="location" defaultValue={filters.location || ''} className={a.filterSelect} aria-label="Destination">
                  <option value="">All Destinations</option>
                  {locations.map(v => <option key={v} value={v}>{v}</option>)}
                </select>
                <select name="type" defaultValue={filters.type || ''} className={a.filterSelect} aria-label="Activity">
                  <option value="">All Activities</option>
                  {types.map(v => <option key={v} value={v}>{v}</option>)}
                </select>
                <select name="thrill" defaultValue={filters.thrill || ''} className={a.filterSelect} aria-label="Thrill Level">
                  <option value="">Thrill Level</option>
                  {thrills.map(v => <option key={v} value={v}>{v}</option>)}
                </select>
                <select name="duration" defaultValue={filters.duration || ''} className={a.filterSelect} aria-label="Duration">
                  <option value="">Duration</option>
                  <option value="short">Under 1 hour</option>
                  <option value="medium">1–3 hours</option>
                  <option value="long">3+ hours</option>
                </select>
                <select name="price" defaultValue={filters.price || ''} className={a.filterSelect} aria-label="Budget">
                  <option value="">Budget</option>
                  <option value="under-2500">Under ₹2,500</option>
                  <option value="2500-5000">₹2,500–5,000</option>
                  <option value="over-5000">Above ₹5,000</option>
                </select>
                <button type="submit" className={a.filterSubmit}>
                  Apply
                </button>
                {active && <Link href="/adventures#adventure-collection" className={a.clearLink}>Clear</Link>}
              </form>

              {/* Panel 4: Mobile destination pill + collapsible filters */}
              <div className={a.mobileFilters}>
                <details>
                  <summary className={a.mobileFilterSummary}>
                    <span>{filters.location || 'All Destinations'} · {filters.type || 'All Activities'}</span>
                    <span>Filters ▾</span>
                  </summary>
                  <form action="/adventures#adventure-collection" method="get" className={a.mobileFilterBody}>
                    {filters.q && <input type="hidden" name="q" value={filters.q} />}
                    <select name="location" defaultValue={filters.location || ''} className={a.filterSelect} aria-label="Mobile destination">
                      <option value="">All Destinations</option>
                      {locations.map(v => <option key={v} value={v}>{v}</option>)}
                    </select>
                    <select name="type" defaultValue={filters.type || ''} className={a.filterSelect} aria-label="Mobile activity">
                      <option value="">All Activities</option>
                      {types.map(v => <option key={v} value={v}>{v}</option>)}
                    </select>
                    <select name="thrill" defaultValue={filters.thrill || ''} className={a.filterSelect} aria-label="Mobile thrill level">
                      <option value="">Thrill Level</option>
                      {thrills.map(v => <option key={v} value={v}>{v}</option>)}
                    </select>
                    <select name="duration" defaultValue={filters.duration || ''} className={a.filterSelect} aria-label="Mobile duration">
                      <option value="">Duration</option>
                      <option value="short">Under 1 hour</option>
                      <option value="medium">1–3 hours</option>
                      <option value="long">3+ hours</option>
                    </select>
                    <select name="price" defaultValue={filters.price || ''} className={a.filterSelect} aria-label="Mobile budget">
                      <option value="">Budget</option>
                      <option value="under-2500">Under ₹2,500</option>
                      <option value="2500-5000">₹2,500–5,000</option>
                      <option value="over-5000">Above ₹5,000</option>
                    </select>
                    <button type="submit" className={a.filterSubmit}>Apply filters</button>
                    {active && <Link href="/adventures#adventure-collection" className={a.clearLink}>Clear filters</Link>}
                  </form>
                </details>
              </div>
            </>
          )}

          <p className={a.resultCount} aria-live="polite">
            {visible.length} {visible.length === 1 ? 'activity' : 'activities'}
            {active ? ' matching your selection' : ' available independently'}
          </p>

          {visible.length > 0 ? (
            <div className={a.cardGrid}>
              {visible.map(activity => (
                <ActivityCard key={activity.id} activity={activity} />
              ))}
            </div>
          ) : (
            <div className={a.emptyState}>
              <h3>{active ? 'No activities match those filters.' : 'Adventure activities are coming soon.'}</h3>
              <p>
                {active
                  ? 'Try clearing a filter or searching another destination.'
                  : 'Looking to book bungee jumping, paragliding, rafting or ziplining on its own? Talk to our team and we will arrange a verified slot.'}
              </p>
              {active ? (
                <Link href="/adventures#adventure-collection" className={a.filterSubmit}>Show all activities</Link>
              ) : (
                <a
                  className={a.filterSubmit}
                  href={waLink('Hi StayLocal! I would like to book an independent adventure activity.')}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Ask on WhatsApp ↗
                </a>
              )}
            </div>
          )}
        </section>
      </main>
      <Footer />
    </>
  )
}
