'use client'
import { useState } from 'react'

import AdminRowDeleteButton from './AdminRowDeleteButton'
import AdminSearchInput from './AdminSearchInput'
import AdminTableScroll from './AdminTableScroll'
import styles from '@/app/admin/admin-shell.module.css'

export interface AdminExperienceRow {
  id: number
  title: string
  location: string
  category: string
  status: string
}

export default function AdminExperiencesTable({
  experiences,
  canDelete = false,
}: {
  experiences: AdminExperienceRow[]
  canDelete?: boolean
}) {
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')
  const needle = query.trim().toLowerCase()

  const filtered = needle
    ? experiences.filter(e =>
        [e.title, e.location, e.category, e.status]
          .join(' ')
          .toLowerCase()
          .includes(needle),
      )
    : experiences

  const headers = canDelete
    ? ['Title', 'Location', 'Category', 'Status', 'Actions']
    : ['Title', 'Location', 'Category', 'Status']

  return (
    <div>
      <AdminSearchInput
        value={query}
        onChange={setQuery}
        placeholder="Search experiences by title, location, category, or status…"
        label="Search experiences"
        totalCount={experiences.length}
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
                {headers.map(h => (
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
              {filtered.map(e => (
                <tr key={e.id} style={{ borderTop: '1px solid var(--border-light)' }}>
                  <td style={td}>{e.title}</td>
                  <td style={td}>{e.location}</td>
                  <td style={td}>{e.category}</td>
                  <td style={td}>
                    <span
                      style={{
                        fontSize: 11,
                        padding: '3px 8px',
                        borderRadius: 999,
                        background: e.status === 'published' ? '#d1fae5' : '#f3f4f6',
                        color: e.status === 'published' ? '#065f46' : '#6b7280',
                      }}
                    >
                      {e.status}
                    </span>
                  </td>
                  {canDelete && (
                    <td style={td}>
                      <AdminRowDeleteButton
                        endpoint={`/api/admin/experiences/${e.id}`}
                        itemName={e.title}
                        onError={setError}
                      />
                    </td>
                  )}
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={headers.length} style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 14 }}>
                    {experiences.length === 0 ? 'No experiences yet' : 'No matching experiences'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </AdminTableScroll>
      </div>
    </div>
  )
}

const td: React.CSSProperties = { padding: '12px 16px', fontSize: 13, whiteSpace: 'nowrap' }
