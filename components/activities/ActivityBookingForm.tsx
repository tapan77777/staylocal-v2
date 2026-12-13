'use client'
import { useState } from 'react'

import { calculatePackageTotal, formatInr } from '@/lib/pricing'
import { waLink } from '@/lib/config'
import { sessionIsBookable, type ActivityRecord } from '@/lib/activities/schema'
import a from './Activities.module.css'

interface ActivityBookingFormProps {
  activity: ActivityRecord
  minDate: string
  initialOption?: string
  initialSession?: string
}

export default function ActivityBookingForm({
  activity,
  minDate,
  initialOption = '',
  initialSession = '',
}: ActivityBookingFormProps) {
  const options = activity.options.filter(o => o.status === 'published')
  const [optionKey, setOptionKey] = useState(
    options.some(o => o.key === initialOption) ? initialOption : options[0]?.key ?? '',
  )
  const option = options.find(o => o.key === optionKey)
  const bookableSessions = activity.sessions.filter(sessionIsBookable)
  const [sessionId, setSessionId] = useState(
    bookableSessions.some(item => item.id === initialSession) ? initialSession : bookableSessions[0]?.id ?? '',
  )
  const session = bookableSessions.find(item => item.id === sessionId)
  const [activityDate, setActivityDate] = useState('')
  const [people, setPeople] = useState(2)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  const unitPrice = option?.sellingPrice ?? session?.priceAdult ?? activity.startingPrice
  const maxGuests = Math.min(20, session?.maxGuests ?? 20)
  const clampedPeople = Math.max(1, Math.min(maxGuests, people))
  const total = unitPrice !== null ? calculatePackageTotal(unitPrice, clampedPeople) : null

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)

    if (activity.content.previewOnly) {
      setError('')
      setDone(true)
      return
    }

    setBusy(true)
    setError('')
    try {
      const response = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: fields.get('name'),
          phone: fields.get('phone'),
          email: fields.get('email'),
          message: fields.get('message'),
          people: clampedPeople,
          month: activityDate,
          tripSlug: activity.slug,
          packageId: option?.packageId ?? activity.packageId,
          activitySelection: {
            activityDate,
            ...(sessionId ? { sessionId } : {}),
          },
        }),
      })
      const result = await response.json()
      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Your activity request could not be saved.')
      }
      setDone(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Please try again or WhatsApp us.')
    } finally {
      setBusy(false)
    }
  }

  if (activity.content.enquiryOnly) {
    return (
      <section id="activity-enquiry" className={a.bookingCard} aria-labelledby="activity-enquiry-heading">
        <h2 id="activity-enquiry-heading">Enquire for {activity.content.activityType}</h2>
        <p className={a.formNote} style={{ marginTop: 0, marginBottom: 14 }}>
          Independent booking — no trek or tour needed. Message us on WhatsApp for live weather and slot availability.
        </p>
        <a
          className={a.primaryBtn}
          href={waLink(`Hi StayLocal! I'd like to book ${activity.title}${option ? ` (${option.label})` : ''} independently.`)}
          target="_blank"
          rel="noopener noreferrer"
        >
          Check Availability on WhatsApp ↗
        </a>
      </section>
    )
  }

  return (
    <section id="activity-enquiry" className={a.bookingCard} aria-labelledby="activity-enquiry-heading">
      <h2 id="activity-enquiry-heading">
        {done
          ? activity.content.previewOnly
            ? 'Preview validated.'
            : 'Request received.'
          : `Choose Your ${activity.content.activityType} Experience`}
      </h2>

      {done ? (
        <div role="status">
          <p className={a.prose} style={{ fontSize: 14, marginBottom: 14 }}>
            {activity.content.previewOnly
              ? 'Frontend form validation succeeded. Backend persistence (/api/bookings) will be wired in the next implementation phase.'
              : 'We’ll confirm your selected slot, eligibility details and payment link shortly — no tour package required.'}
          </p>
          <a
            className={a.primaryBtn}
            href={waLink(`Hi StayLocal! I want to book ${activity.title} (${option?.label ?? 'Standard'}) on ${activityDate || 'a preferred date'} for ${clampedPeople} participant(s).`)}
            target="_blank"
            rel="noopener noreferrer"
          >
            Check Availability on WhatsApp ↗
          </a>
        </div>
      ) : (
        <form onSubmit={submit}>
          {options.length > 0 && (
            <div className={a.optionStack} role="radiogroup" aria-label="Activity option">
              {options.map(item => {
                const selected = item.key === optionKey
                return (
                  <label
                    key={item.key}
                    className={`${a.optionRadio} ${selected ? a.optionRadioActive : ''}`}
                  >
                    <input
                      type="radio"
                      name="activityOption"
                      value={item.key}
                      checked={selected}
                      onChange={() => setOptionKey(item.key)}
                    />
                    <div className={a.optionLeft}>
                      <span className={a.radioDot} aria-hidden />
                      <div>
                        <strong>{item.label}</strong>
                        {item.summary && <small>{item.summary}</small>}
                      </div>
                    </div>
                    <span className={a.optionPrice}>
                      {item.sellingPrice !== null ? formatInr(item.sellingPrice) : 'On request'}
                    </span>
                  </label>
                )
              })}
            </div>
          )}

          <label className={a.fieldLabel}>
            Select Date
            <input
              name="activityDate"
              type="date"
              min={minDate}
              value={activityDate}
              onChange={e => setActivityDate(e.target.value)}
              required
            />
          </label>

          {bookableSessions.length > 0 && (
            <label className={a.fieldLabel}>
              Time Slot
              <select value={sessionId} onChange={e => setSessionId(e.target.value)}>
                {bookableSessions.map(slot => (
                  <option key={slot.id} value={slot.id}>{slot.label}</option>
                ))}
              </select>
            </label>
          )}

          <div className={a.stepperRow}>
            <span>Participants</span>
            <div className={a.stepper}>
              <button
                type="button"
                aria-label="Decrease participants"
                onClick={() => setPeople(p => Math.max(1, p - 1))}
              >
                −
              </button>
              <strong aria-live="polite" data-testid="participants-count">{clampedPeople}</strong>
              <button
                type="button"
                aria-label="Increase participants"
                onClick={() => setPeople(p => Math.min(maxGuests, p + 1))}
              >
                +
              </button>
            </div>
          </div>

          <div className={a.totalRow} aria-live="polite">
            <span>Estimated Total</span>
            <strong>{total === null ? 'Confirm with us' : formatInr(total)}</strong>
          </div>

          <label className={a.fieldLabel}>
            Your Name
            <input name="name" autoComplete="name" minLength={2} maxLength={120} required />
          </label>

          <label className={a.fieldLabel}>
            Phone / WhatsApp
            <input name="phone" type="tel" autoComplete="tel" required />
          </label>

          <label className={a.fieldLabel}>
            Email (for slot &amp; feedback link)
            <input name="email" type="email" autoComplete="email" required />
          </label>

          <label className={a.fieldLabel}>
            Notes (optional)
            <textarea name="message" rows={2} maxLength={1000} placeholder="Preferred time or questions…" />
          </label>

          {error && <p role="alert" className={a.formError}>{error}</p>}

          <button type="submit" className={a.primaryBtn} disabled={busy}>
            {busy ? 'Sending…' : activity.content.previewOnly ? 'Test preview booking' : 'Book activity slot'}
          </button>

          <a
            className={a.whatsappBtn}
            href={waLink(`Hi StayLocal! I'd like to check availability for ${activity.title} (${option?.label ?? 'Standard'}) for ${clampedPeople} guest(s).`)}
            target="_blank"
            rel="noopener noreferrer"
          >
            Check Availability on WhatsApp ↗
          </a>

          <p className={a.formNote}>
            Standalone booking — no tour or trek required. Age, weight &amp; weather conditions are confirmed before slot lock.
          </p>
        </form>
      )}
    </section>
  )
}
