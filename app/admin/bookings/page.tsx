import { trekSystemEnabled } from '@/lib/treks/flags'
import { activitySystemEnabled } from '@/lib/activities/flags'
import { cloudflareEmailConfigured } from '@/lib/feedback/email'
import { feedbackSystemEnabled } from '@/lib/feedback/flags'
import { formatInr } from '@/lib/pricing'
import { prisma } from '@/lib/prisma'
import BookingActions from '@/components/admin/BookingActions'
import AdminTableScroll from '@/components/admin/AdminTableScroll'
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
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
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
              {bookings.map(b => {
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
                      {trekSelections.has(b.id) && (
                        <>
                          <small style={{ display: 'block', marginTop: 5 }}>
                            {trekSelections.get(b.id)!.departureLabel}
                          </small>
                          <small style={{ display: 'block', marginTop: 4 }}>
                            {formatInr(trekSelections.get(b.id)!.priceAdult)} / person ·{' '}
                            {b.estimatedPrice !== null
                              ? `${formatInr(b.estimatedPrice)} estimated total`
                              : 'quote pending'}
                          </small>
                        </>
                      )}
                      {activitySelections.has(b.id) && (
                        <>
                          <small style={{ display: 'block', marginTop: 5 }}>
                            {activitySelections.get(b.id)!.activityDate} ·{' '}
                            {activitySelections.get(b.id)!.sessionLabel}
                          </small>
                          <small style={{ display: 'block', marginTop: 4 }}>
                            {formatInr(activitySelections.get(b.id)!.priceAdult)} / person ·{' '}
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
                    <td style={td}>{new Date(b.createdAt).toLocaleDateString('en-IN')}</td>
                    <td style={td}>
                      <BookingActions
                        id={b.id}
                        current={b.status}
                        customerEmail={b.email}
                        customerPhone={b.phone}
                        feedbackEnabled={fbEnabled}
                        emailConfigured={emailConfigured}
                        inviteSummary={inviteByBooking.get(b.id) ?? null}
                      />
                    </td>
                  </tr>
                )
              })}
              {bookings.length === 0 && (
                <tr>
                  <td colSpan={9} style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 14 }}>
                    No bookings found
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
