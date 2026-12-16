'use client'
import { useState } from 'react'
import Link from 'next/link'
import { brand } from '@/lib/config'

interface Trip {
  slug: string
  title: string
}

interface Props {
  trips: Trip[]
}

export default function EnquiryForm({ trips }: Props) {
  const [form, setForm] = useState({ name: '', phone: '', email: '', people: 2, tripSlug: '', month: '' })
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const set = (k: string, v: string | number) => setForm(f => ({ ...f, [k]: v }))

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.success) {
        setError(data.error || 'Could not submit enquiry. Please try again or WhatsApp us.')
        return
      }
      setSubmitted(true)
    } catch {
      setError('Network error — please WhatsApp us if this keeps failing.')
    } finally {
      setLoading(false)
    }
  }

  if (submitted) {
    return (
      <section id="enquiry" role="status" style={sectionStyle}>
        <div
          style={{
            maxWidth: 540,
            margin: '0 auto',
            background: '#fff',
            borderRadius: 24,
            padding: '44px 32px',
            border: '1px solid var(--border)',
            boxShadow: 'var(--shadow-md)',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 999,
              background: 'var(--green-light)',
              color: 'var(--green)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 16,
              fontSize: 26,
              fontWeight: 700,
            }}
          >
            ✓
          </div>
          <h3 style={{ fontFamily: 'var(--font-playfair)', fontSize: 26, marginBottom: 8 }}>
            Enquiry received
          </h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.6, marginBottom: 20 }}>
            A real person from our team will reply {brand.responseTime} on WhatsApp with availability,
            final quote, and next steps. This is an enquiry — nothing is booked yet.
          </p>
        </div>
      </section>
    )
  }

  return (
    <section id="enquiry" style={sectionStyle}>
      <div
        style={{
          maxWidth: 1100,
          margin: '0 auto',
          display: 'grid',
          gap: 36,
          gridTemplateColumns: 'minmax(0, 1fr)',
          alignItems: 'start',
        }}
        className="enquiry-grid"
      >
        <div style={{ maxWidth: 460 }}>
          <h2 className="section-title">Let’s plan your trip</h2>
          <p style={{ marginTop: 16, lineHeight: 1.7 }}>
            Tell us where you’d like to go and who’s coming. We’ll reply on WhatsApp {brand.responseTime} with a personal itinerary and quote.
          </p>
          <p style={{ marginTop: 12 }}>Nothing is booked until you confirm.</p>
          <button type="button" aria-haspopup="dialog" style={{ minHeight: 48, color: 'var(--green-dark)', textDecoration: 'underline', cursor: 'pointer' }}
            onClick={() => window.dispatchEvent(new CustomEvent('planner:open'))}>
            Still deciding? Find a trip
          </button>
        </div>

        {trips.length === 0 ? (
          <Link href="/contact" style={{ fontWeight: 600, textDecoration: 'underline' }}>Talk to our team about your trip →</Link>
        ) : <form
          onSubmit={submit}
          style={{
            background: '#fff',
            borderRadius: 24,
            padding: '28px 24px',
            border: '1px solid var(--border)',
            boxShadow: 'var(--shadow-md)',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}
        >
          <label style={labelStyle}>
            Full name
            <input
              required
              autoComplete="name" placeholder="e.g. Priya Sharma"
              value={form.name}
              onChange={e => set('name', e.target.value)}
              style={inputStyle}
            />
          </label>
          <label style={labelStyle}>
            Phone / WhatsApp number
            <input
              required
              type="tel" autoComplete="tel"
              placeholder="e.g. 98765 43210"
              value={form.phone}
              onChange={e => set('phone', e.target.value)}
              style={inputStyle}
            />
          </label>
          <label style={labelStyle}>
            Email <span style={{ fontWeight: 400, color: 'var(--text-secondary)' }}>(optional)</span>
            <input
              type="email" autoComplete="email"
              placeholder="For written confirmation"
              value={form.email}
              onChange={e => set('email', e.target.value)}
              style={inputStyle}
            />
          </label>
          <label style={labelStyle}>
            Which trip?
            <select
              required
              value={form.tripSlug}
              onChange={e => set('tripSlug', e.target.value)}
              style={inputStyle}
            >
              <option value="">Choose a trip</option>
              {trips.map(t => (
                <option key={t.slug} value={t.slug}>{t.title}</option>
              ))}
            </select>
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <label style={labelStyle}>
              Travellers
              <input
                type="number"
                min={1}
                max={50}
                value={form.people}
                onChange={e => set('people', Math.max(1, parseInt(e.target.value) || 1))}
                style={inputStyle}
              />
            </label>
            <label style={labelStyle}>
              Travel month
              <select value={form.month} onChange={e => set('month', e.target.value)} style={inputStyle}>
                <option value="">Not sure yet</option>
                {['January','February','March','April','May','June','July','August','September','October','November','December'].map(m => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </label>
          </div>

          {error && (
            <p role="alert" style={{ fontSize: 13, color: '#b91c1c', background: '#fef2f2', padding: '10px 12px', borderRadius: 10 }}>
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              background: 'var(--green-dark)',
              color: '#fff',
              border: 'none',
              borderRadius: 999,
              padding: '14px',
              fontSize: 15,
              fontWeight: 700,
              cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.7 : 1,
              boxShadow: '0 10px 24px -10px rgba(29,158,117,0.6)',
              fontFamily: 'inherit',
            }}
          >
            {loading ? 'Sending…' : 'Request my trip plan →'}
          </button>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', textAlign: 'center', lineHeight: 1.5 }}>
            By submitting you agree to our{' '}
            <Link href="/privacy" style={{ color: 'var(--text-secondary)' }}>Privacy Policy</Link>. We only
            use your details to respond to this enquiry.
          </p>
        </form>}
      </div>

      <style>{`
        @media (min-width: 820px) {
          .enquiry-grid { grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr) !important; gap: 56px !important; }
        }
      `}</style>
    </section>
  )
}

const sectionStyle: React.CSSProperties = {
  background: 'linear-gradient(180deg, var(--bg) 0%, #F3EEE3 100%)',
  padding: 'clamp(56px, 9vh, 96px) 20px',
}

const inputStyle: React.CSSProperties = {
  padding: '12px 14px',
  borderRadius: 12,
  border: '1.5px solid var(--border)',
  fontSize: 16,
  minWidth: 0,
  fontFamily: 'inherit',
  width: '100%',
  background: '#fff',
  color: '#1a1a1a',
}

const labelStyle: React.CSSProperties = {
  minWidth: 0,
  fontSize: 12,
  fontWeight: 600,
  color: 'var(--text-secondary)',
  display: 'flex',
  flexDirection: 'column',
  gap: 6,
}
