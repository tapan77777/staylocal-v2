'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

import {
  ACTIVITY_SEASONS,
  ACTIVITY_TYPES,
  SESSION_STATUSES,
  THRILL_LEVELS,
  activityPublicationProblems,
  activityWriteSchema,
  emptyActivity,
  type ActivityContent,
  type ActivityRecord,
  type ActivityType,
  type ActivityWrite,
  type AdminActivityRecord,
  type ThrillLevel,
} from '@/lib/activities/schema'
import { slugify } from '@/lib/trip-builder'
import ActivityDetail from '@/components/activities/ActivityDetail'
import TrekMediaField from './TrekMediaField'
import ActivityOptionsEditor from './ActivityOptionsEditor'
import s from './TrekBuilder.module.css'

const STEPS = [
  'Overview',
  'Specs & eligibility',
  'Flow & media',
  'Options & slots',
  'Safety & packing',
  'FAQs, SEO & review',
] as const

const blankPhoto = () => ({ src: '', alt: '', caption: '' })
const numeric = (value: string) => (value === '' ? null : Number(value))

function fromRecord(record: AdminActivityRecord): ActivityWrite {
  return {
    title: record.title,
    slug: record.slug,
    summary: record.summary,
    destination: record.destination,
    startingPrice: record.startingPrice,
    status: record.status === 'published' ? 'published' : 'draft',
    content: structuredClone(record.content),
    privatePricing: structuredClone(record.privatePricing ?? []),
    sessions: structuredClone(record.sessions ?? []),
    expectedUpdatedAt: record.updatedAt,
    publishConfirmed: false,
  }
}

function TextList({
  label,
  value,
  onChange,
}: {
  label: string
  value: string[]
  onChange: (values: string[]) => void
}) {
  return (
    <label>
      {label}
      <textarea rows={4} value={value.join('\n')} onChange={e => onChange(e.target.value.split('\n'))} />
      <small>One item per line</small>
    </label>
  )
}

interface ActivityBuilderProps {
  initial?: AdminActivityRecord
  writeEnabled: boolean
}

export default function ActivityBuilder({ initial, writeEnabled }: ActivityBuilderProps) {
  const router = useRouter()
  const [record, setRecord] = useState<AdminActivityRecord | undefined>(initial)
  const [values, setValues] = useState<ActivityWrite>(() => (initial ? fromRecord(initial) : emptyActivity()))
  const [step, setStep] = useState(0)
  const [preview, setPreview] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const c = values.content
  const issues = activityPublicationProblems(values)

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (dirty) {
        event.preventDefault()
        event.returnValue = ''
      }
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  function patch(patchValues: Partial<ActivityWrite>) {
    setValues(old => ({
      ...old,
      ...patchValues,
      publishConfirmed: patchValues.publishConfirmed ?? false,
    }))
    setDirty(true)
    setError('')
    setMessage('')
  }

  function content(patchContent: Partial<ActivityContent>) {
    patch({ content: { ...c, ...patchContent } })
  }

  async function save(status: 'draft' | 'published') {
    const parsed = activityWriteSchema.safeParse({ ...values, status })
    if (!parsed.success) {
      setError(`${parsed.error.issues[0]?.path.join('.') || 'payload'}: ${parsed.error.issues[0]?.message}`)
      return
    }
    if (status === 'published' && (issues.length > 0 || !values.publishConfirmed)) {
      setError(issues.length ? issues.join(' ') : 'Confirm the publication review before publishing.')
      setStep(5)
      return
    }
    if (
      status === 'draft' &&
      record?.status === 'published' &&
      !window.confirm('Unpublish this activity and save it as a draft?')
    ) {
      return
    }

    setBusy(true)
    setError('')
    try {
      const response = await fetch(
        record ? `/api/admin/activities/${record.id}` : '/api/admin/activities',
        {
          method: record ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(parsed.data),
        },
      )
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'The activity could not be saved.')
      setRecord(result)
      setValues(fromRecord(result))
      setDirty(false)
      setMessage(
        status === 'published'
          ? 'Adventure activity published. Its standalone page is now live.'
          : 'Draft saved. Public visitors cannot see it.',
      )
      if (!record) router.replace(`/admin/trips/${result.id}/edit`)
      router.refresh()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Save failed. Your local changes are still here.')
    } finally {
      setBusy(false)
    }
  }

  function showPreview() {
    if (!values.title) {
      setError('Add a title before previewing.')
      return
    }
    setPreview(true)
  }

  function completeReview() {
    if (issues.length) {
      setError(issues.join(' '))
      return
    }
    patch({ publishConfirmed: true })
    setMessage('Review complete. This standalone activity is ready to publish.')
  }

  const previewRecord: ActivityRecord = {
    id: record?.id ?? 0,
    packageId: record?.packageId ?? 0,
    title: values.title,
    slug: values.slug,
    summary: values.summary,
    destination: values.destination,
    startingPrice: values.startingPrice,
    status: values.status,
    updatedAt: record?.updatedAt ?? new Date().toISOString(),
    content: c,
    sessions: values.sessions,
    options: c.pricingOptions,
  }

  if (preview) {
    return (
      <div className={s.preview}>
        <button type="button" className={s.secondary} onClick={() => setPreview(false)}>
          ← Back to Adventure Builder
        </button>
        <ActivityDetail activity={previewRecord} />
      </div>
    )
  }

  return (
    <div className={s.builder}>
      <header className={s.header}>
        <div>
          <p className={s.eyebrow}>StayLocal · Adventure studio</p>
          <h1>{record ? 'Edit standalone activity' : 'Create Adventure'}</h1>
          <p>Author independent activities (bungee, paragliding, rafting, ziplining, sky cycling) bookable on their own.</p>
        </div>
        <Link href="/admin/trips" className={s.back}>
          ← All packages
        </Link>
      </header>

      {!writeEnabled && (
        <p className={s.notice}>
          Saving is disabled until ADVENTURE_SYSTEM_ENABLED=1 and ADVENTURE_WRITES_ENABLED are active in the environment.
        </p>
      )}

      <nav aria-label="Adventure Builder sections" className={s.steps}>
        {STEPS.map((label, i) => (
          <button
            key={label}
            type="button"
            aria-current={step === i ? 'step' : undefined}
            onClick={() => setStep(i)}
          >
            <span>{String(i + 1).padStart(2, '0')}</span>
            {label}
          </button>
        ))}
      </nav>

      <div className={s.workspace}>
        <section className={s.panel} aria-labelledby="activity-builder-section-title">
          <p className={s.eyebrow}>
            Section {step + 1} of {STEPS.length}
          </p>
          <h2 id="activity-builder-section-title">{STEPS[step]}</h2>

          <fieldset disabled={busy} className={s.fields}>
            {step === 0 && (
              <>
                <label>
                  Title
                  <input
                    value={values.title}
                    onChange={e =>
                      patch({
                        title: e.target.value,
                        ...(!record && (!values.slug || values.slug === slugify(values.title))
                          ? { slug: slugify(e.target.value) }
                          : {}),
                      })
                    }
                  />
                </label>

                <label>
                  Slug
                  <input
                    value={values.slug}
                    readOnly={!!record}
                    onChange={e => patch({ slug: e.target.value })}
                  />
                  <small>
                    Existing URLs are protected. Public path: /adventures/{values.slug || 'your-slug'}
                  </small>
                </label>

                <div className={s.two}>
                  <label>
                    Activity type
                    <select
                      value={c.activityType}
                      onChange={e => content({ activityType: e.target.value as ActivityType })}
                    >
                      {ACTIVITY_TYPES.map(type => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Region
                    <input value={c.region} onChange={e => content({ region: e.target.value })} placeholder="e.g. Uttarakhand" />
                  </label>
                </div>

                <div className={s.two}>
                  <label>
                    Public destination display
                    <input value={values.destination} onChange={e => patch({ destination: e.target.value })} placeholder="e.g. Rishikesh, Uttarakhand" />
                  </label>
                  <label>
                    Launch / hub location
                    <input value={c.hubLocation} onChange={e => content({ hubLocation: e.target.value })} placeholder="e.g. Mohan Chatti, Rishikesh" />
                  </label>
                </div>

                <label>
                  Short summary
                  <textarea rows={3} value={values.summary} onChange={e => patch({ summary: e.target.value })} />
                </label>

                <label>
                  Description
                  <textarea rows={6} value={c.description} onChange={e => content({ description: e.target.value })} />
                </label>

                <TextList label="Highlights" value={c.highlights} onChange={highlights => content({ highlights })} />
              </>
            )}

            {step === 1 && (
              <>
                <div className={s.two}>
                  <label>
                    Thrill level
                    <select
                      value={c.thrillLevel}
                      onChange={e => content({ thrillLevel: e.target.value as ThrillLevel })}
                    >
                      {THRILL_LEVELS.map(level => (
                        <option key={level} value={level}>{level}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Duration in minutes
                    <input
                      type="number"
                      min={5}
                      max={1440}
                      value={c.durationMinutes}
                      onChange={e => content({ durationMinutes: Number(e.target.value) || 30 })}
                    />
                  </label>
                </div>

                <label>
                  Duration display label
                  <input value={c.durationLabel} onChange={e => content({ durationLabel: e.target.value })} placeholder="e.g. 9–24 km · 2–4 hours" />
                </label>

                <div className={s.two}>
                  <label>
                    Minimum age (years)
                    <input type="number" min={4} max={80} value={c.minAge ?? ''} onChange={e => content({ minAge: numeric(e.target.value) })} />
                  </label>
                  <label>
                    Maximum age (years)
                    <input type="number" min={10} max={90} value={c.maxAge ?? ''} onChange={e => content({ maxAge: numeric(e.target.value) })} />
                  </label>
                </div>

                <div className={s.two}>
                  <label>
                    Minimum weight (kg)
                    <input type="number" min={15} max={200} value={c.minWeightKg ?? ''} onChange={e => content({ minWeightKg: numeric(e.target.value) })} />
                  </label>
                  <label>
                    Maximum weight (kg)
                    <input type="number" min={20} max={250} value={c.maxWeightKg ?? ''} onChange={e => content({ maxWeightKg: numeric(e.target.value) })} />
                  </label>
                </div>

                <label>
                  Reporting point / meeting landmark
                  <input value={c.reportingPoint} onChange={e => content({ reportingPoint: e.target.value })} />
                </label>

                <label>
                  Reporting window
                  <input value={c.reportingWindow} onChange={e => content({ reportingWindow: e.target.value })} placeholder="e.g. 08:30 AM – 04:00 PM" />
                </label>

                <fieldset className={s.checks}>
                  <legend>Best seasons</legend>
                  {ACTIVITY_SEASONS.map(season => (
                    <label key={season}>
                      <input
                        type="checkbox"
                        checked={c.seasons.includes(season)}
                        onChange={e =>
                          content({
                            seasons: e.target.checked
                              ? [...c.seasons, season]
                              : c.seasons.filter(item => item !== season),
                          })
                        }
                      />
                      {season}
                    </label>
                  ))}
                </fieldset>

                <label>
                  Suitability note
                  <textarea rows={3} value={c.suitability} onChange={e => content({ suitability: e.target.value })} />
                </label>
              </>
            )}

            {step === 2 && (
              <>
                <h3>Step-by-step experience flow</h3>
                {c.steps.map((item, i) => (
                  <fieldset className={s.group} key={i}>
                    <legend>
                      Step {item.step} · {item.title || 'New step'}
                    </legend>
                    <button
                      type="button"
                      className={s.remove}
                      onClick={() =>
                        content({
                          steps: c.steps
                            .filter((_, idx) => idx !== i)
                            .map((sItem, idx) => ({ ...sItem, step: idx + 1 })),
                        })
                      }
                    >
                      Remove step
                    </button>
                    <div className={s.two}>
                      <label>
                        Step title
                        <input
                          value={item.title}
                          onChange={e =>
                            content({
                              steps: c.steps.map((sItem, idx) => (idx === i ? { ...sItem, title: e.target.value } : sItem)),
                            })
                          }
                        />
                      </label>
                      <label>
                        Duration badge
                        <input
                          value={item.durationLabel}
                          placeholder="e.g. 20 mins"
                          onChange={e =>
                            content({
                              steps: c.steps.map((sItem, idx) => (idx === i ? { ...sItem, durationLabel: e.target.value } : sItem)),
                            })
                          }
                        />
                      </label>
                    </div>
                    <label>
                      Detail
                      <textarea
                        rows={3}
                        value={item.detail}
                        onChange={e =>
                          content({
                            steps: c.steps.map((sItem, idx) => (idx === i ? { ...sItem, detail: e.target.value } : sItem)),
                          })
                        }
                      />
                    </label>
                  </fieldset>
                ))}
                <button
                  type="button"
                  className={s.secondary}
                  onClick={() =>
                    content({
                      steps: [...c.steps, { step: c.steps.length + 1, title: '', detail: '', durationLabel: '' }],
                    })
                  }
                >
                  + Add experience step
                </button>

                <TrekMediaField label="Hero photograph" value={c.hero} onChange={hero => content({ hero })} />

                {c.gallery.map((photo, i) => (
                  <div key={i}>
                    <TrekMediaField
                      label={`Gallery photo ${i + 1}`}
                      value={photo}
                      onChange={value =>
                        content({ gallery: c.gallery.map((p, idx) => (idx === i ? value : p)) })
                      }
                    />
                    <button
                      type="button"
                      className={s.remove}
                      onClick={() => content({ gallery: c.gallery.filter((_, idx) => idx !== i) })}
                    >
                      Remove gallery photo {i + 1}
                    </button>
                  </div>
                ))}

                <button
                  type="button"
                  className={s.secondary}
                  onClick={() => content({ gallery: [...c.gallery, blankPhoto()] })}
                >
                  + Add gallery photo
                </button>
              </>
            )}

            {step === 3 && (
              <>
                <label className={s.checkbox}>
                  <input
                    type="checkbox"
                    checked={c.enquiryOnly}
                    onChange={e =>
                      patch({
                        content: { ...c, enquiryOnly: e.target.checked },
                        ...(e.target.checked ? { startingPrice: null } : {}),
                      })
                    }
                  />
                  Enquiry-only · slots &amp; pricing on WhatsApp
                </label>

                <label>
                  Starting price per person (INR)
                  <input
                    type="number"
                    min={1}
                    max={10000000}
                    disabled={c.enquiryOnly || c.pricingOptions.length > 0}
                    value={values.startingPrice ?? ''}
                    onChange={e => patch({ startingPrice: numeric(e.target.value) })}
                  />
                </label>

                <ActivityOptionsEditor
                  options={c.pricingOptions}
                  savedKeys={record?.content.pricingOptions.map(o => o.key) ?? []}
                  costs={values.privatePricing}
                  onChange={(pricingOptions, privatePricing) =>
                    patch({ content: { ...c, pricingOptions }, privatePricing })
                  }
                />

                <h3>Time slots / batch windows</h3>
                {values.sessions.map((session, i) => (
                  <fieldset className={s.group} key={session.id || session.key}>
                    <legend>
                      Slot {i + 1} · {session.label || 'New slot'}
                    </legend>
                    <label>
                      Slot label
                      <input
                        value={session.label}
                        placeholder="e.g. Morning Batch (09:00 AM)"
                        onChange={e =>
                          patch({
                            sessions: values.sessions.map((item, idx) => (idx === i ? { ...item, label: e.target.value } : item)),
                          })
                        }
                      />
                    </label>
                    <div className={s.two}>
                      <label>
                        Start time
                        <input
                          value={session.startTime}
                          placeholder="09:00"
                          onChange={e =>
                            patch({
                              sessions: values.sessions.map((item, idx) => (idx === i ? { ...item, startTime: e.target.value } : item)),
                            })
                          }
                        />
                      </label>
                      <label>
                        End time
                        <input
                          value={session.endTime}
                          placeholder="11:30"
                          onChange={e =>
                            patch({
                              sessions: values.sessions.map((item, idx) => (idx === i ? { ...item, endTime: e.target.value } : item)),
                            })
                          }
                        />
                      </label>
                    </div>
                    <div className={s.two}>
                      <label>
                        Slot status
                        <select
                          value={session.status}
                          onChange={e =>
                            patch({
                              sessions: values.sessions.map((item, idx) =>
                                idx === i ? { ...item, status: e.target.value as typeof item.status } : item,
                              ),
                            })
                          }
                        >
                          {SESSION_STATUSES.map(status => (
                            <option key={status} value={status}>{status}</option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Max participants per batch
                        <input
                          type="number"
                          min={1}
                          max={100}
                          value={session.maxGuests ?? ''}
                          onChange={e =>
                            patch({
                              sessions: values.sessions.map((item, idx) =>
                                idx === i ? { ...item, maxGuests: numeric(e.target.value) } : item,
                              ),
                            })
                          }
                        />
                      </label>
                    </div>
                    <label>
                      Slot notes (optional)
                      <input
                        value={session.notes}
                        onChange={e =>
                          patch({
                            sessions: values.sessions.map((item, idx) => (idx === i ? { ...item, notes: e.target.value } : item)),
                          })
                        }
                      />
                    </label>
                    {!session.id && (
                      <button
                        type="button"
                        className={s.remove}
                        onClick={() => patch({ sessions: values.sessions.filter((_, idx) => idx !== i) })}
                      >
                        Remove unsaved slot
                      </button>
                    )}
                  </fieldset>
                ))}
                <button
                  type="button"
                  className={s.secondary}
                  onClick={() =>
                    patch({
                      sessions: [
                        ...values.sessions,
                        {
                          id: '',
                          key: `slot-${crypto.randomUUID().slice(0, 8)}`,
                          label: '',
                          startTime: '',
                          endTime: '',
                          status: 'ACTIVE',
                          priceAdult: null,
                          maxGuests: null,
                          notes: '',
                        },
                      ],
                    })
                  }
                >
                  + Add time slot
                </button>
              </>
            )}

            {step === 4 && (
              <>
                <label>
                  Operator safety &amp; equipment certification
                  <textarea
                    rows={4}
                    value={c.safetyCertification}
                    onChange={e => content({ safetyCertification: e.target.value })}
                  />
                </label>
                <TextList
                  label="Medical / safety restrictions"
                  value={c.medicalRestrictions}
                  onChange={medicalRestrictions => content({ medicalRestrictions })}
                />
                <TextList label="Inclusions" value={c.inclusions} onChange={inclusions => content({ inclusions })} />
                <TextList label="Exclusions" value={c.exclusions} onChange={exclusions => content({ exclusions })} />
                <TextList label="What to carry" value={c.whatToCarry} onChange={whatToCarry => content({ whatToCarry })} />
              </>
            )}

            {step === 5 && (
              <>
                {c.faqs.map((faq, i) => (
                  <fieldset className={s.group} key={i}>
                    <legend>FAQ {i + 1}</legend>
                    <label>
                      Question
                      <input
                        value={faq.q}
                        onChange={e =>
                          content({ faqs: c.faqs.map((item, idx) => (idx === i ? { ...item, q: e.target.value } : item)) })
                        }
                      />
                    </label>
                    <label>
                      Answer
                      <textarea
                        rows={3}
                        value={faq.a}
                        onChange={e =>
                          content({ faqs: c.faqs.map((item, idx) => (idx === i ? { ...item, a: e.target.value } : item)) })
                        }
                      />
                    </label>
                    <button
                      type="button"
                      className={s.remove}
                      onClick={() => content({ faqs: c.faqs.filter((_, idx) => idx !== i) })}
                    >
                      Remove FAQ
                    </button>
                  </fieldset>
                ))}
                <button
                  type="button"
                  className={s.secondary}
                  onClick={() => content({ faqs: [...c.faqs, { q: '', a: '' }] })}
                >
                  + Add FAQ
                </button>

                <label>
                  SEO title
                  <input maxLength={160} value={c.seo.title} onChange={e => content({ seo: { ...c.seo, title: e.target.value } })} />
                </label>
                <label>
                  Meta description
                  <textarea maxLength={320} rows={3} value={c.seo.description} onChange={e => content({ seo: { ...c.seo, description: e.target.value } })} />
                </label>
                <label>
                  Social preview image URL
                  <input value={c.seo.socialImage} onChange={e => content({ seo: { ...c.seo, socialImage: e.target.value } })} />
                </label>

                <div className={s.review}>
                  <h3>Publication review</h3>
                  {issues.length > 0 ? (
                    <ul>
                      {issues.map(item => <li key={item}>{item}</li>)}
                    </ul>
                  ) : (
                    <p>Required safety, media, and pricing checks are complete. Confirm below before publishing.</p>
                  )}
                  <label className={s.checkbox}>
                    <input
                      type="checkbox"
                      checked={values.publishConfirmed}
                      onChange={e => patch({ publishConfirmed: e.target.checked })}
                    />
                    I reviewed the eligibility limits, safety information, media, and standalone pricing for publication.
                  </label>
                </div>
              </>
            )}
          </fieldset>

          {error && <p className={s.error} role="alert">{error}</p>}
          {message && <p className={s.success} role="status">{message}</p>}

          <div className={s.sectionActions}>
            <button type="button" className={s.secondary} disabled={!step} onClick={() => setStep(step - 1)}>
              ← Previous
            </button>
            <button
              type="button"
              className={s.secondary}
              onClick={() => (step === STEPS.length - 1 ? completeReview() : setStep(step + 1))}
            >
              {step === STEPS.length - 1 ? 'Review complete' : 'Next section →'}
            </button>
          </div>
        </section>

        <aside className={s.side}>
          <p className={s.eyebrow}>Standalone Adventure</p>
          <h3>{values.title || 'Independent activity setup'}</h3>
          <p>{values.summary || 'Customers can book this activity without any trek or tour package.'}</p>
          <dl>
            <dt>Type</dt>
            <dd>{c.activityType}</dd>
            <dt>Thrill</dt>
            <dd>{c.thrillLevel}</dd>
            <dt>Starting / person</dt>
            <dd>{values.startingPrice ? `₹${values.startingPrice.toLocaleString('en-IN')}` : 'Option or enquiry'}</dd>
          </dl>
          <button type="button" className={s.secondary} onClick={showPreview}>
            Preview activity
          </button>
          {record && (
            <Link className={s.back} href={`/admin/trips/${record.id}/preview`} target="_blank">
              Preview saved content ↗
            </Link>
          )}
        </aside>
      </div>

      <footer className={s.saveBar}>
        <span>
          {dirty ? 'Unsaved changes' : record ? 'Saved content' : 'New draft'}
          {record ? ` · ${record.status}` : ''}
        </span>
        <button type="button" className={s.secondary} onClick={showPreview}>
          Preview
        </button>
        <button type="button" className={s.secondary} disabled={busy || !writeEnabled} onClick={() => void save('draft')}>
          Save draft
        </button>
        <button type="button" className={s.primary} disabled={busy || !writeEnabled} onClick={() => void save('published')}>
          {busy ? 'Saving…' : 'Publish activity'}
        </button>
      </footer>
    </div>
  )
}
