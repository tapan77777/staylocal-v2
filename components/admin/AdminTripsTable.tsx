'use client'
import { useState } from 'react'
import Link from 'next/link'

import AdminRowDeleteButton from './AdminRowDeleteButton'
import AdminSearchInput from './AdminSearchInput'
import AdminTableScroll from './AdminTableScroll'
import styles from '@/app/admin/admin-shell.module.css'

export interface AdminTripRow {
  id: number
  slug: string
  title: string
  location: string
  category: string
  price: number
  status: string
  image: string
  kind: string
}

export default function AdminTripsTable({
  trips,
  canDelete = false,
}: {
  trips: AdminTripRow[]
  canDelete?: boolean
}) {
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')
  const needle = query.trim().toLowerCase()

  const filtered = needle
    ? trips.filter(t =>
        [t.title, t.slug, t.location, t.category, t.kind, t.status]
          .join(' ')
          .toLowerCase()
          .includes(needle),
      )
    : trips

  return (
    <>
      <AdminSearchInput
        value={query}
        onChange={setQuery}
        placeholder="Search trips by title, location, category, type (Trek/Tour/Activity), or status…"
        label="Search trips"
        totalCount={trips.length}
        filteredCount={filtered.length}
      />

      {error && (
        <p
          role="alert"
          style={{
            marginBottom: 12,
            padding: '10px 14px',
            borderRadius: 10,
            background: '#fee2e2',
            color: '#991b1b',
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          {error}
        </p>
      )}

      <div className={styles.tableCard}>
        <AdminTableScroll>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: 'var(--bg-muted)' }}>
                {['Image', 'Title', 'Category', 'Price', 'Status', 'Actions'].map(h => (
                  <th
                    key={h}
                    style={{
                      padding: '12px 16px',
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
              {filtered.map(trip => (
                <tr key={trip.id} style={{ borderTop: '1px solid var(--border-light)' }}>
                  <td style={{ padding: '12px 16px' }}>
                    {trip.image ? (
                      // eslint-disable-next-line @next/next/no-img-element -- arbitrary admin cover preview
                      <img src={trip.image} alt="" style={{ width: 60, height: 40, objectFit: 'cover', borderRadius: 8 }} />
                    ) : (
                      <div style={{ width: 60, height: 40, background: 'var(--bg-muted)', borderRadius: 8 }} />
                    )}
                  </td>
                  <td style={td}>
                    <p style={{ fontWeight: 600 }}>{trip.title}</p>
                    <small>{trip.kind}</small>
                    <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>{trip.location}</p>
                  </td>
                  <td style={td}>{trip.category}</td>
                  <td style={td}>₹{trip.price.toLocaleString('en-IN')}</td>
                  <td style={td}>
                    <span
                      style={{
                        fontSize: 11,
                        padding: '3px 8px',
                        borderRadius: 999,
                        background: trip.status === 'published' ? '#d1fae5' : '#f3f4f6',
                        color: trip.status === 'published' ? '#065f46' : '#6b7280',
                      }}
                    >
                      {trip.status}
                    </span>
                  </td>
                  <td style={td}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', minWidth: 165 }}>
                      <Link
                        href={`/admin/trips/${trip.id}/edit`}
                        style={{
                          fontSize: 11,
                          padding: '5px 10px',
                          borderRadius: 999,
                          background: '#e8f5f0',
                          color: '#0d6b50',
                          textDecoration: 'none',
                          fontWeight: 600,
                        }}
                      >
                        Edit
                      </Link>
                      <Link
                        href={
                          trip.kind === 'TREK'
                            ? `/treks/${trip.slug}`
                            : trip.kind === 'ACTIVITY'
                              ? `/adventures/${trip.slug}`
                              : `/trip/${trip.slug}`
                        }
                        target="_blank"
                        style={{
                          fontSize: 11,
                          padding: '5px 10px',
                          borderRadius: 999,
                          background: '#f3f4f6',
                          color: '#374151',
                          textDecoration: 'none',
                          fontWeight: 600,
                        }}
                      >
                        View ↗
                      </Link>
                      {canDelete && (
                        <AdminRowDeleteButton
                          endpoint={`/api/admin/trips/${trip.id}`}
                          itemName={trip.title}
                          onError={setError}
                        />
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 14 }}>
                    {trips.length === 0 ? 'No trips yet' : 'No trips match your search'}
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
