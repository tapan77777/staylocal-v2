import { getClassifications } from '@/lib/treks/store'
import { prisma } from '@/lib/prisma'
import Link from 'next/link'
import AdminTableScroll from '@/components/admin/AdminTableScroll'
import { requireAdmin } from '@/lib/requireAdmin'
import styles from '../admin-shell.module.css'

export const dynamic = 'force-dynamic'

export default async function AdminTrips() {
  await requireAdmin()
  const trips = await prisma.trip.findMany({ orderBy: { createdAt: 'desc' } })

  const kinds = new Map((await getClassifications(trips.map(t => t.id))).map(c => [c.tripId, c.kind]))
  return (
    <>
      <div className={styles.pageHeader}>
        <h1 style={{ fontFamily: 'var(--font-playfair)', fontSize: 26, fontWeight: 700 }}>Trips</h1>
        <Link href="/admin/trips/new" style={{ background: 'var(--green)', color: '#fff', padding: '10px 20px', borderRadius: 999, textDecoration: 'none', fontWeight: 600, fontSize: 14, whiteSpace: 'nowrap' }}>
          + Add New Trip
        </Link>
      </div>
      <div className={styles.tableCard}>
        <AdminTableScroll>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: 'var(--bg-muted)' }}>
                {['Image','Title','Category','Price','Status','Actions'].map(h => (
                  <th key={h} style={{ padding: '12px 16px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {trips.map(trip => (
                <tr key={trip.id} style={{ borderTop: '1px solid var(--border-light)' }}>
                  <td style={{ padding: '12px 16px' }}>
                    {trip.image ? (
                      <img src={trip.image} alt="" style={{ width: 60, height: 40, objectFit: 'cover', borderRadius: 8 }} />
                    ) : (
                      <div style={{ width: 60, height: 40, background: 'var(--bg-muted)', borderRadius: 8 }} />
                    )}
                  </td>
                  <td style={td}>
                    <p style={{ fontWeight: 600 }}>{trip.title}</p><small>{kinds.get(trip.id) ?? 'Legacy · unclassified'}</small>
                    <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>{trip.location}</p>
                  </td>
                  <td style={td}>{trip.category}</td>
                  <td style={td}>₹{trip.price.toLocaleString('en-IN')}</td>
                  <td style={td}>
                    <span style={{ fontSize: 11, padding: '3px 8px', borderRadius: 999, background: trip.status === 'published' ? '#d1fae5' : '#f3f4f6', color: trip.status === 'published' ? '#065f46' : '#6b7280' }}>
                      {trip.status}
                    </span>
                  </td>
                  <td style={td}>
                    <Link href={`/admin/trips/${trip.id}/edit`} style={{ fontSize: 13, color: 'var(--green)', textDecoration: 'none', fontWeight: 600 }}>Edit</Link>
                    {' · '}
                    <Link href={kinds.get(trip.id) === 'TREK' ? `/treks/${trip.slug}` : kinds.get(trip.id) === 'ACTIVITY' ? `/adventures/${trip.slug}` : `/trip/${trip.slug}`} target="_blank" style={{ fontSize: 13, color: 'var(--text-secondary)', textDecoration: 'none' }}>View</Link>
                  </td>
                </tr>
              ))}
              {trips.length === 0 && (
                <tr><td colSpan={6} style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 14 }}>No trips yet</td></tr>
              )}
            </tbody>
          </table>
        </AdminTableScroll>
      </div>
    </>
  )
}

const td: React.CSSProperties = { padding: '12px 16px', fontSize: 13, color: '#1a1a1a', whiteSpace: 'nowrap' }
