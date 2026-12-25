import { trekSystemEnabled } from '@/lib/treks/flags'
import { activitySystemEnabled } from '@/lib/activities/flags'
import { cloudflareEmailConfigured } from '@/lib/feedback/email'
import { feedbackSystemEnabled } from '@/lib/feedback/flags'
import { prisma } from '@/lib/prisma'
import AdminBookingsTable from '@/components/admin/AdminBookingsTable'
import { requireAdmin } from '@/lib/requireAdmin'

export const dynamic = 'force-dynamic'

export default async function AdminBookings({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>
}) {
  await requireAdmin('admin')
  const { status } = await searchParams
  const allowed = ['pending', 'confirmed', 'completed', 'cancelled']
  const safeStatus = status && allowed.includes(status) ? status : undefined
  const bookings = await prisma.booking.findMany({
    where: safeStatus ? { status: safeStatus } : {},
    orderBy: { createdAt: 'desc' },
  })

  const bookingIds = bookings.map(b => b.id)

  const selections = trekSystemEnabled()
    ? await prisma.trekEnquiry.findMany({ where: { bookingId: { in: bookingIds } } })
    : []
  const trekSelections = new Map(selections.map(s => [s.bookingId, s]))

  const actSelections =
    activitySystemEnabled() && bookingIds.length
      ? await prisma.activityEnquiry.findMany({ where: { bookingId: { in: bookingIds } } })
      : []
  const activitySelections = new Map(actSelections.map(s => [s.bookingId, s]))

  const fbEnabled = feedbackSystemEnabled()
  const emailConfigured = cloudflareEmailConfigured()
  const invites =
    fbEnabled && bookingIds.length
      ? await prisma.feedbackInvite.findMany({
          where: { bookingId: { in: bookingIds } },
          include: { feedback: { select: { shareId: true } } },
        })
      : []
  const inviteByBooking = new Map(
    invites.map(inv => [
      inv.bookingId,
      {
        emailStatus: inv.emailStatus,
        usedAt: inv.usedAt ? inv.usedAt.toISOString() : null,
        shareId: inv.feedback?.shareId ?? null,
      },
    ]),
  )

  const rows = bookings.map(b => ({
    id: b.id,
    name: b.name,
    phone: b.phone,
    email: b.email,
    tripSlug: b.tripSlug,
    people: b.people,
    month: b.month,
    status: b.status,
    estimatedPrice: b.estimatedPrice,
    createdAtLabel: new Date(b.createdAt).toLocaleDateString('en-IN'),
    trekSelection: trekSelections.has(b.id)
      ? {
          departureLabel: trekSelections.get(b.id)!.departureLabel,
          priceAdult: trekSelections.get(b.id)!.priceAdult,
        }
      : null,
    activitySelection: activitySelections.has(b.id)
      ? {
          activityDate: activitySelections.get(b.id)!.activityDate,
          sessionLabel: activitySelections.get(b.id)!.sessionLabel,
          priceAdult: activitySelections.get(b.id)!.priceAdult,
        }
      : null,
    inviteSummary: inviteByBooking.get(b.id) ?? null,
  }))

  const statuses = ['all', 'pending', 'confirmed', 'completed', 'cancelled']

  return (
    <>
      <h1 style={{ fontFamily: 'var(--font-playfair)', fontSize: 26, fontWeight: 700, marginBottom: 12 }}>
        Bookings
      </h1>
      {fbEnabled && !emailConfigured && (
        <p
          style={{
            marginBottom: 16,
            padding: '10px 14px',
            borderRadius: 12,
            background: '#e8f5f0',
            color: '#0d6b50',
            fontSize: 13,
            lineHeight: 1.5,
          }}
        >
          Manual WhatsApp feedback mode is active (Cloudflare email standby until a custom domain is connected). Click{' '}
          <strong>Complete &amp; WhatsApp</strong> in any booking row to generate a customer&apos;s feedback link and message them directly.
        </p>
      )}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
        {statuses.map(s => (
          <a
            key={s}
            href={s === 'all' ? '/admin/bookings' : `/admin/bookings?status=${s}`}
            style={{
              padding: '6px 16px',
              borderRadius: 999,
              fontSize: 13,
              fontWeight: (status ?? 'all') === s ? 700 : 400,
              background: (status ?? 'all') === s ? 'var(--green)' : 'var(--bg-muted)',
              color: (status ?? 'all') === s ? '#fff' : 'var(--text-secondary)',
              textDecoration: 'none',
              textTransform: 'capitalize',
            }}
          >
            {s}
          </a>
        ))}
      </div>
      <AdminBookingsTable
        bookings={rows}
        feedbackEnabled={fbEnabled}
        emailConfigured={emailConfigured}
      />
    </>
  )
}
