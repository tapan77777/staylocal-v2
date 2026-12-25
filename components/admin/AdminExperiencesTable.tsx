'use client'
import { useState } from 'react'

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
}: {
  experiences: AdminExperienceRow[]
}) {
  const [query, setQuery] = useState('')
  const needle = query.trim().toLowerCase()

  const filtered = needle
    ? experiences.filter(e =>
        [e.title, e.location, e.category, e.status]
          .join(' ')
          .toLowerCase()
          .includes(needle),
      )
    : experiences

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

      <div className={styles.tableCard}>
        <AdminTableScroll>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: 'var(--bg-muted)' }}>
                {['Title', 'Location', 'Category', 'Status'].map(h => (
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
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={4} style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 14 }}>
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
