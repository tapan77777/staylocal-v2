import Link from 'next/link'

import { formatInr } from '@/lib/pricing'
import { todayInIndia } from '@/lib/treks/schema'
import {
  formatDurationMinutes,
  formatEligibilityRange,
  sessionIsBookable,
  type ActivityRecord,
} from '@/lib/activities/schema'
import { activityStructuredData, safeJsonLd } from '@/lib/activities/seo'
import ActivityGallery from './ActivityGallery'
import ActivityCard from './ActivityCard'
import ActivityBookingForm from './ActivityBookingForm'
import a from './Activities.module.css'

interface ActivityDetailProps {
  activity: ActivityRecord
  related?: ActivityRecord[]
  initialOption?: string
  initialSession?: string
}

export default function ActivityDetail({
  activity,
  related = [],
  initialOption,
  initialSession,
}: ActivityDetailProps) {
  const c = activity.content
  const minDate = todayInIndia()
  const activeSessions = activity.sessions.filter(sessionIsBookable)
  const galleryPhotos = [c.hero, ...c.gallery.filter(g => g.src !== c.hero.src)].filter(p => Boolean(p.src))

  const specs = [
    {
      label: 'Duration',
      value: c.durationLabel || formatDurationMinutes(c.durationMinutes),
      icon: (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
        </svg>
      ),
    },
    {
      label: 'Thrill Level',
      value: c.thrillLevel,
      icon: (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z" />
        </svg>
      ),
    },
    {
      label: 'Eligibility',
      value: `${formatEligibilityRange(c.minAge, c.maxAge, 'yrs')} · ${formatEligibilityRange(c.minWeightKg, c.maxWeightKg, 'kg')}`,
      icon: (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <circle cx="12" cy="8" r="4" /><path d="M5 20a7 7 0 0 1 14 0" />
        </svg>
      ),
    },
    {
      label: 'Best Season',
      value: c.seasons.join(' · ') || 'Weather dependent',
      icon: (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" />
        </svg>
      ),
    },
  ]

  return (
    <article className={a.page}>
      {!c.previewOnly && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(activityStructuredData(activity)) }}
        />
      )}

      <div className={a.detailWrap}>
        {c.previewOnly && (
          <p className={a.previewNotice}>
            FRONTEND UI PREVIEW · Sample activity layout &amp; booking controls. Backend database &amp; API persistence come in the next phase.
          </p>
        )}

        <nav className={a.crumbs} aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span>›</span>
          <Link href="/adventures">Adventures</Link>
          <span>›</span>
          <span>{activity.title}</span>
        </nav>

        {/* ── Panel 3 Top Split: Photo Gallery + Key Spec Grid ── */}
        <header className={a.detailHeroSplit}>
          <ActivityGallery photos={galleryPhotos} fallbackTitle={activity.title} />

          <div className={a.heroInfo}>
            <p className={a.eyebrow}>{activity.destination || c.region}</p>
            <h1>{activity.title}</h1>
            <p className={a.heroLead}>{activity.summary}</p>

            <div className={a.specGrid} role="region" aria-label="Activity quick specifications">
              {specs.map(item => (
                <div key={item.label} className={a.specTile}>
                  <span className={a.specIcon}>{item.icon}</span>
                  <div>
                    <small>{item.label}</small>
                    <strong>{item.value}</strong>
                  </div>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', marginTop: 4 }}>
              <span className={a.standalonePill}>Standalone activity · No tour required</span>
              {c.reportingWindow && (
                <span style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                  Reporting: {c.reportingWindow}
                </span>
              )}
            </div>
          </div>
        </header>

        {/* ── Panel 3 Body: Tabs + Content Left | Booking Card Right ── */}
        <div className={a.detailBody}>
          <div>
            <nav className={a.tabNav} aria-label="Activity sections">
              <a href="#overview">Overview</a>
              <a href="#options-slots">Options</a>
              <a href="#experience-flow">Experience</a>
              <a href="#safety-rules">Safety</a>
              <a href="#what-to-carry">What to Carry</a>
              {c.faqs.length > 0 && <a href="#faqs">FAQs</a>}
            </nav>

            {/* Overview */}
            <section id="overview" className={a.sectionBlock}>
              <h2>An adventure you&apos;ll never forget.</h2>
              <p className={a.prose}>{c.description}</p>
              {c.suitability && (
                <p className={a.prose} style={{ marginTop: 12, color: 'var(--green-dark)', fontWeight: 500 }}>
                  {c.suitability}
                </p>
              )}
              {c.highlights.length > 0 && (
                <div className={a.highlightChips}>
                  {c.highlights.map((item, idx) => (
                    <span key={idx}>{item}</span>
                  ))}
                </div>
              )}
            </section>

            {/* Reporting & Slots */}
            <section id="options-slots" className={a.sectionBlock}>
              <h2>Reporting point &amp; batch slots</h2>
              <p className={a.prose}>
                <strong>Meeting point:</strong> {c.reportingPoint || c.hubLocation}
              </p>
              {activeSessions.length > 0 && (
                <div className={a.slotGrid}>
                  {activeSessions.map(slot => (
                    <div key={slot.id} className={a.slotCard}>
                      <strong>{slot.label}</strong>
                      {(slot.startTime || slot.endTime) && (
                        <small>{slot.startTime} – {slot.endTime}</small>
                      )}
                      {slot.notes && <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--text-secondary)' }}>{slot.notes}</p>}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Experience Flow */}
            {c.steps.length > 0 && (
              <section id="experience-flow" className={a.sectionBlock}>
                <h2>What happens step-by-step</h2>
                <ol className={a.stepList}>
                  {c.steps.map(step => (
                    <li key={step.step} className={a.stepCard}>
                      <span className={a.stepNum}>{step.step}</span>
                      <div>
                        <div className={a.stepHead}>
                          <h3>{step.title}</h3>
                          {step.durationLabel && <span>{step.durationLabel}</span>}
                        </div>
                        <p>{step.detail}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </section>
            )}

            {/* Safety & Eligibility */}
            <section id="safety-rules" className={a.sectionBlock}>
              <h2>Safety, eligibility &amp; restrictions</h2>
              {c.safetyCertification && <p className={a.prose}>{c.safetyCertification}</p>}
              <div className={a.safetyGrid}>
                {c.medicalRestrictions.length > 0 && (
                  <div className={a.safetyAlert}>
                    <h3>Not permitted if you have:</h3>
                    <ul>
                      {c.medicalRestrictions.map((item, idx) => <li key={idx}>{item}</li>)}
                    </ul>
                  </div>
                )}
                <div className={a.inclusionCard}>
                  <h3>Included in your slot</h3>
                  <ul>
                    {c.inclusions.map((item, idx) => <li key={idx}>{item}</li>)}
                  </ul>
                  {c.exclusions.length > 0 && (
                    <>
                      <h3 style={{ marginTop: 14 }}>Plan separately</h3>
                      <ul>
                        {c.exclusions.map((item, idx) => <li key={idx}>{item}</li>)}
                      </ul>
                    </>
                  )}
                </div>
              </div>
            </section>

            {/* What to Carry */}
            {c.whatToCarry.length > 0 && (
              <section id="what-to-carry" className={a.sectionBlock}>
                <h2>What to carry</h2>
                <ul className={a.carryPills}>
                  {c.whatToCarry.map((item, idx) => <li key={idx}>{item}</li>)}
                </ul>
                <p style={{ marginTop: 14, fontSize: 13 }}>
                  <Link href="/cancellation" style={{ color: 'var(--green-dark)', fontWeight: 600 }}>
                    Read weather &amp; cancellation terms ↗
                  </Link>
                </p>
              </section>
            )}

            {/* FAQs */}
            {c.faqs.length > 0 && (
              <section id="faqs" className={a.sectionBlock}>
                <h2>Frequently asked questions</h2>
                {c.faqs.map((f, idx) => (
                  <details key={idx} className={a.faq}>
                    <summary>{f.q}</summary>
                    <p>{f.a}</p>
                  </details>
                ))}
              </section>
            )}

            {/* Related Activities */}
            {related.length > 0 && (
              <section className={a.sectionBlock}>
                <h2>More standalone adventures</h2>
                <div className={a.cardGrid} style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
                  {related.map(item => <ActivityCard key={item.id} activity={item} />)}
                </div>
              </section>
            )}
          </div>

          <aside className={a.bookingColumn}>
            <ActivityBookingForm
              activity={activity}
              minDate={minDate}
              initialOption={initialOption}
              initialSession={initialSession}
            />
          </aside>
        </div>
      </div>

      {/* Mobile sticky CTA bar */}
      <div data-booking-bar className={a.mobileBar}>
        <div>
          <small>Standalone activity</small>
          <strong>
            {c.enquiryOnly || activity.startingPrice === null
              ? 'Enquire for price'
              : `From ${formatInr(activity.startingPrice)}`}
          </strong>
        </div>
        <a href="#activity-enquiry">Book slot ↗</a>
      </div>
    </article>
  )
}
