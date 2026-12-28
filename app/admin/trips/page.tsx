import { getClassifications } from '@/lib/treks/store'
import { prisma } from '@/lib/prisma'
import Link from 'next/link'
import AdminTripsTable from '@/components/admin/AdminTripsTable'
import { requireAdmin } from '@/lib/requireAdmin'
import styles from '../admin-shell.module.css'

export const dynamic = 'force-dynamic'

export default async function AdminTrips() {
  const session = await requireAdmin()
  const canDelete = (session.user as { role?: string } | undefined)?.role === 'admin'
  const trips = await prisma.trip.findMany({ orderBy: { createdAt: 'desc' } })

  const kinds = new Map((await getClassifications(trips.map(t => t.id))).map(c => [c.tripId, c.kind]))
  const rows = trips.map(trip => ({
    id: trip.id,
    slug: trip.slug,
    title: trip.title,
    location: trip.location,
    category: trip.category,
    price: trip.price,
    status: trip.status,
    image: trip.image,
    kind: kinds.get(trip.id) ?? 'Legacy · unclassified',
  }))

  return (
    <>
      <div className={styles.pageHeader}>
        <h1 style={{ fontFamily: 'var(--font-playfair)', fontSize: 26, fontWeight: 700 }}>Trips</h1>
        <Link
          href="/admin/trips/new"
          style={{
            background: 'var(--green)',
            color: '#fff',
            padding: '10px 20px',
            borderRadius: 999,
            textDecoration: 'none',
            fontWeight: 600,
            fontSize: 14,
            whiteSpace: 'nowrap',
          }}
        >
          + Add New Trip
        </Link>
      </div>
      <AdminTripsTable trips={rows} canDelete={canDelete} />
    </>
  )
}
