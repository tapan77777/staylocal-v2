'use client'
import { useState } from 'react'

import AdminSearchInput from './AdminSearchInput'
import AdminTableScroll from './AdminTableScroll'
import styles from '@/app/admin/admin-shell.module.css'

export interface AdminUserRow {
  id: number
  name: string
  email: string
  role: string
  createdAtLabel: string
}

export default function AdminUsersTable({ users }: { users: AdminUserRow[] }) {
  const [query, setQuery] = useState('')
  const needle = query.trim().toLowerCase()

  const filtered = needle
    ? users.filter(u =>
        [u.name, u.email, u.role].join(' ').toLowerCase().includes(needle),
      )
    : users

  return (
    <>
      <AdminSearchInput
        value={query}
        onChange={setQuery}
        placeholder="Search users by name, email, or role…"
        label="Search users"
        totalCount={users.length}
        filteredCount={filtered.length}
      />

      <div className={styles.tableCard}>
        <AdminTableScroll>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: 'var(--bg-muted)' }}>
                {['Name', 'Email', 'Role', 'Joined'].map(h => (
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
              {filtered.map(u => (
                <tr key={u.id} style={{ borderTop: '1px solid var(--border-light)' }}>
                  <td style={td}>{u.name}</td>
                  <td style={td}>{u.email}</td>
                  <td style={td}>
                    <span
                      style={{
                        fontSize: 11,
                        padding: '3px 8px',
                        borderRadius: 999,
                        background: u.role === 'admin' ? '#dbeafe' : '#f3f4f6',
                        color: u.role === 'admin' ? '#1d4ed8' : '#6b7280',
                      }}
                    >
                      {u.role}
                    </span>
                  </td>
                  <td style={td}>{u.createdAtLabel}</td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={4} style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 14 }}>
                    {users.length === 0 ? 'No users found' : 'No matching users'}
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

const td: React.CSSProperties = { padding: '12px 16px', fontSize: 13, whiteSpace: 'nowrap' }
