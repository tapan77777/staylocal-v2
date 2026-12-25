import { prisma } from '@/lib/prisma'
import AdminRecentBookingsTable from '@/components/admin/AdminRecentBookingsTable'
import { requireAdmin } from '@/lib/requireAdmin'

export const dynamic = 'force-dynamic'

export default async function AdminDashboard() {
  const session = await requireAdmin()
  const canManageBookings = (session.user as { role?: string }).role === 'admin'
  const [totalTrips, publishedTrips, totalBookings, pendingBookings, recentBookings] = await Promise.all([
    prisma.trip.count(),
    prisma.trip.count({ where: { status: 'published' } }),
    canManageBookings ? prisma.booking.count() : Promise.resolve(0),
    canManageBookings ? prisma.booking.count({ where: { status: 'pending' } }) : Promise.resolve(0),
    canManageBookings ? prisma.booking.findMany({ orderBy: { createdAt: 'desc' }, take: 25 }) : Promise.resolve([]),
  ])

  const stats = [
    { label: 'Total Trips', value: totalTrips, color: '#1a1a1a' },
    { label: 'Published', value: publishedTrips, color: 'var(--green)' },
    ...(canManageBookings
      ? [
          { label: 'Total Bookings', value: totalBookings, color: '#1a1a1a' },
          { label: 'Pending', value: pendingBookings, color: '#d97706' },
        ]
      : []),
  ]

  const recentRows = recentBookings.map(b => ({
    id: b.id,
    name: b.name,
    phone: b.phone,
    tripSlug: b.tripSlug,
    people: b.people,
    month: b.month,
    status: b.status,
    createdAtLabel: new Date(b.createdAt).toLocaleDateString('en-IN'),
  }))

  return (
    <>
      <h1 style={{ fontFamily: 'var(--font-playfair)', fontSize: 26, fontWeight: 700, marginBottom: 24 }}>Dashboard</h1>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 14, marginBottom: 32 }}>
        {stats.map(s => (
          <div key={s.label} style={{ background: '#fff', border: '1px solid var(--border)', borderRadius: 16, padding: '18px 16px' }}>
            <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 8 }}>{s.label}</p>
            <p style={{ fontSize: 30, fontWeight: 700, color: s.color }}>{s.value}</p>
          </div>
        ))}
      </div>

      {canManageBookings && <AdminRecentBookingsTable bookings={recentRows} />}
    </>
  )
}
