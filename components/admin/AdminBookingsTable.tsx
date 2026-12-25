'use client'
import { useState } from 'react'

import { formatInr } from '@/lib/pricing'
import AdminSearchInput from './AdminSearchInput'
import AdminTableScroll from './AdminTableScroll'
import BookingActions from './BookingActions'

export interface AdminBookingRow {
  id: number
  name: string
  phone: string
  email: string
  tripSlug: string
  people: number
  month: string
  status: string
  estimatedPrice: number | null
  createdAtLabel: string
  trekSelection: {
    departureLabel: string
    priceAdult: number
  } | null
  activitySelection: {
    activityDate: string
    sessionLabel: string
    priceAdult: number
  } | null
  inviteSummary: {
    emailStatus: string
    usedAt: string | null
    shareId: string | null
  } | null
}

export default function AdminBookingsTable({
  bookings,
  feedbackEnabled,
  emailConfigured,
}: {
  bookings: AdminBookingRow[]
  feedbackEnabled: boolean
  emailConfigured: boolean
}) {
  const [query, setQuery] = useState('')
  const needle = query.trim().toLowerCase()

  const filtered = needle
    ? bookings.filter(b =>
        [
          b.name,
          b.phone,
          b.email,
          b.tripSlug,
          b.month,
          b.status,
          b.trekSelection?.departureLabel ?? '',
          b.activitySelection?.activityDate ?? '',
          b.activitySelection?.sessionLabel ?? '',
        ]
          .join(' ')
          .toLowerCase()
          .includes(needle),
      )
    : bookings

  return (
    <>
      <AdminSearchInput
        value={query}
        onChange={setQuery}
        placeholder="Search bookings by customer name, phone, email, trip, or month…"
        label="Search bookings"
        totalCount={bookings.length}
        filteredCount={filtered.length}
      />

      <div style={{ background: '#fff', border: '1px solid var(--border)', borderRadius: 16, overflow: 'clip' }}>
        <AdminTableScroll>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: 'var(--bg-muted)' }}>
                {['Name', 'Phone', 'Email', 'Trip', 'People', 'Month', 'Status', 'Date', 'Actions'].map(h => (
                  <th
                    key={h}
                    style={{
                      padding: '10px 16px',
                      textAlign: 'left',
                      fontSize: 12,
                      fontWeight: 600,
                      color: 'var(--text-secondary)',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(b => {
                const badgeColors =
                  b.status === 'confirmed'
                    ? { bg: '#d1fae5', color: '#065f46' }
                    : b.status === 'completed'
                      ? { bg: '#e8f5f0', color: '#0d6b50' }
                      : b.status === 'cancelled'
                        ? { bg: '#fee2e2', color: '#991b1b' }
                        : { bg: '#fef3c7', color: '#92400e' }

                return (
                  <tr key={b.id} style={{ borderTop: '1px solid var(--border-light)' }}>
                    <td style={td}>{b.name}</td>
                    <td style={td}>{b.phone}</td>
                    <td style={td}>{b.email || '—'}</td>
                    <td style={td}>
                      {b.tripSlug}
                      {b.trekSelection && (
                        <>
                          <small style={{ display: 'block', marginTop: 5 }}>
                            {b.trekSelection.departureLabel}
                          </small>
                          <small style={{ display: 'block', marginTop: 4 }}>
                            {formatInr(b.trekSelection.priceAdult)} / person ·{' '}
                            {b.estimatedPrice !== null
                              ? `${formatInr(b.estimatedPrice)} estimated total`
                              : 'quote pending'}
                          </small>
                        </>
                      )}
                      {b.activitySelection && (
                        <>
                          <small style={{ display: 'block', marginTop: 5 }}>
                            {b.activitySelection.activityDate} · {b.activitySelection.sessionLabel}
                          </small>
                          <small style={{ display: 'block', marginTop: 4 }}>
                            {formatInr(b.activitySelection.priceAdult)} / person ·{' '}
                            {b.estimatedPrice !== null
                              ? `${formatInr(b.estimatedPrice)} estimated total`
                              : 'quote pending'}
                          </small>
                        </>
                      )}
                    </td>
                    <td style={td}>{b.people}</td>
                    <td style={td}>{b.month || '—'}</td>
                    <td style={td}>
                      <span
                        style={{
                          fontSize: 11,
                          padding: '3px 8px',
                          borderRadius: 999,
                          background: badgeColors.bg,
                          color: badgeColors.color,
                        }}
                      >
                        {b.status}
                      </span>
                    </td>
                    <td style={td}>{b.createdAtLabel}</td>
                    <td style={td}>
                      <BookingActions
                        id={b.id}
                        current={b.status}
                        customerEmail={b.email}
                        customerPhone={b.phone}
                        feedbackEnabled={feedbackEnabled}
                        emailConfigured={emailConfigured}
                        inviteSummary={b.inviteSummary}
                      />
                    </td>
                  </tr>
                )
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={9} style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 14 }}>
                    {bookings.length === 0 ? 'No bookings found' : 'No bookings match your search'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </AdminTableScroll>
      </div>
    </>
  )
}

const td: React.CSSProperties = { padding: '12px 16px', fontSize: 13, color: '#1a1a1a', whiteSpace: 'nowrap' }
