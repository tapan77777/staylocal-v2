'use client'
import { useState } from 'react'
import Link from 'next/link'

import AdminSearchInput from './AdminSearchInput'
import AdminTableScroll from './AdminTableScroll'

export interface RecentBookingRow {
  id: number
  name: string
  phone: string
  tripSlug: string
  people: number
  month: string
  status: string
  createdAtLabel: string
}

export default function AdminRecentBookingsTable({
  bookings,
}: {
  bookings: RecentBookingRow[]
}) {
  const [query, setQuery] = useState('')
  const needle = query.trim().toLowerCase()

  const filtered = needle
    ? bookings.filter(b =>
        [b.name, b.phone, b.tripSlug, b.month, b.status]
          .join(' ')
          .toLowerCase()
          .includes(needle),
      )
    : bookings

  return (
    <div style={{ background: '#fff', border: '1px solid var(--border)', borderRadius: 16, overflow: 'clip' }}>
      <div
        style={{
          padding: '16px 20px',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <h2 style={{ fontWeight: 700, fontSize: 16 }}>Recent Bookings</h2>
        <Link href="/admin/bookings" style={{ fontSize: 13, color: 'var(--green)', textDecoration: 'none', fontWeight: 600 }}>
          View all →
        </Link>
      </div>
      <div style={{ padding: '14px 16px 0' }}>
        <AdminSearchInput
          value={query}
          onChange={setQuery}
          placeholder="Search recent bookings by name, phone, trip, or status…"
          label="Search recent bookings"
          totalCount={bookings.length}
          filteredCount={filtered.length}
        />
      </div>
      <AdminTableScroll>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: 'var(--bg-muted)' }}>
              {['Name', 'Phone', 'Trip', 'People', 'Month', 'Status', 'Date'].map(h => (
                <th
                  key={h}
                  style={{
                    padding: '10px 14px',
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
            {filtered.map(b => (
              <tr key={b.id} style={{ borderTop: '1px solid var(--border-light)' }}>
                <td style={td}>{b.name}</td>
                <td style={td}>{b.phone}</td>
                <td style={td}>{b.tripSlug}</td>
                <td style={td}>{b.people}</td>
                <td style={td}>{b.month || '—'}</td>
                <td style={td}>
                  <span
                    style={{
                      fontSize: 11,
                      padding: '3px 8px',
                      borderRadius: 999,
                      background:
                        b.status === 'confirmed'
                          ? '#d1fae5'
                          : b.status === 'completed'
                            ? '#e8f5f0'
                            : b.status === 'cancelled'
                              ? '#fee2e2'
                              : '#fef3c7',
                      color:
                        b.status === 'confirmed'
                          ? '#065f46'
                          : b.status === 'completed'
                            ? '#0d6b50'
                            : b.status === 'cancelled'
                              ? '#991b1b'
                              : '#92400e',
                    }}
                  >
                    {b.status}
                  </span>
                </td>
                <td style={td}>{b.createdAtLabel}</td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 14 }}>
                  {bookings.length === 0 ? 'No bookings yet' : 'No matching recent bookings'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </AdminTableScroll>
    </div>
  )
}

const td: React.CSSProperties = { padding: '12px 14px', fontSize: 13, color: '#1a1a1a', whiteSpace: 'nowrap' }
