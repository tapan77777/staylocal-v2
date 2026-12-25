import AdminFeedbackManager from '@/components/admin/AdminFeedbackManager'
import { feedbackSystemEnabled } from '@/lib/feedback/flags'
import { listAdminFeedbacks } from '@/lib/feedback/store'
import { requireAdmin } from '@/lib/requireAdmin'

export const dynamic = 'force-dynamic'

export default async function AdminFeedbackPage() {
  await requireAdmin('admin')

  if (!feedbackSystemEnabled()) {
    return (
      <>
        <h1 style={{ fontFamily: 'var(--font-playfair)', fontSize: 26, fontWeight: 700, marginBottom: 12 }}>
          Feedback &amp; Keepsake Showcase
        </h1>
        <div
          style={{
            background: '#ffffff',
            border: '1px solid var(--border)',
            borderRadius: 16,
            padding: '24px',
            maxWidth: 680,
          }}
        >
          <p style={{ fontSize: 14, color: 'var(--text-secondary)', margin: 0, lineHeight: 1.6 }}>
            Feedback moderation and photo showcasing are currently disabled. Apply{' '}
            <code>prisma/upgrades/20261221_feedback_system.sql</code> to your database and set{' '}
            <code>FEEDBACK_SYSTEM_ENABLED=1</code> to enable this workspace.
          </p>
        </div>
      </>
    )
  }

  const rows = await listAdminFeedbacks()
  const items = rows.map(row => ({
    id: row.id,
    shareId: row.shareId,
    productKind: (row.productKind ?? 'TOUR') as 'TREK' | 'TOUR' | 'ACTIVITY',
    customerFirstName: row.customerFirstName,
    overallRating: row.overallRating,
    guideRating: row.guideRating,
    safetyRating: row.safetyRating,
    pacingRating: row.pacingRating,
    communication: row.communication,
    highlight: row.highlight,
    comment: row.comment,
    recommend: row.recommend,
    consentPublishReview: row.consentPublishReview,
    consentFeaturePhotos: row.consentFeaturePhotos,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
    tripTitle: row.trip?.title || row.invite.tripTitle,
    tripLocation: row.invite.tripLocation,
    customerEmail: row.invite.customerEmail,
    photos: row.photos.map(p => ({
      id: p.id,
      cloudinaryUrl: p.cloudinaryUrl,
      templateKey: p.templateKey,
      tagline: p.tagline,
      showcased: p.showcased,
    })),
  }))

  return (
    <>
      <h1 style={{ fontFamily: 'var(--font-playfair)', fontSize: 26, fontWeight: 700, marginBottom: 8 }}>
        Feedback &amp; Keepsake Showcase
      </h1>
      <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 20 }}>
        Review traveller feedback, hide entries immediately if needed, and choose which opted-in keepsake images appear on StayLocal pages.
      </p>
      <AdminFeedbackManager initialItems={items} />
    </>
  )
}
