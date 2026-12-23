import Image from 'next/image'

import { FEEDBACK_BRANDING } from '@/lib/feedback/branding'
import { getShowcasedFeedbackForTrip } from '@/lib/feedback/store'

export default async function TripReviewsShowcase({ tripId }: { tripId: number }) {
  const { reviews, showcasedPhotos } = await getShowcasedFeedbackForTrip(tripId)
  if (reviews.length === 0 && showcasedPhotos.length === 0) {
    return null
  }

  return (
    <section
      aria-labelledby="traveller-memories-heading"
      style={{
        background: '#fafaf8',
        borderTop: '1px solid var(--border)',
        padding: '48px 20px',
      }}
    >
      <div style={{ maxWidth: 1120, margin: '0 auto' }}>
        <span
          style={{
            display: 'inline-block',
            fontSize: 12,
            fontWeight: 700,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            color: 'var(--green-dark)',
            marginBottom: 8,
          }}
        >
          Traveller Stories · {FEEDBACK_BRANDING.instagramHandle}
        </span>
        <h2
          id="traveller-memories-heading"
          style={{
            fontFamily: 'var(--font-playfair), serif',
            fontSize: 'clamp(24px, 3vw, 32px)',
            fontWeight: 700,
            color: 'var(--text-primary)',
            margin: '0 0 22px',
          }}
        >
          Verified Reviews &amp; Keepsake Moments
        </h2>

        {showcasedPhotos.length > 0 && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
              gap: 14,
              marginBottom: reviews.length > 0 ? 28 : 0,
            }}
          >
            {showcasedPhotos.map(photo => (
              <figure
                key={photo.id}
                style={{
                  margin: 0,
                  borderRadius: 14,
                  overflow: 'hidden',
                  background: '#ffffff',
                  border: '1px solid var(--border)',
                }}
              >
                <Image
                  src={photo.url}
                  alt={photo.tagline || `StayLocal traveller photo by ${photo.customerFirstName}`}
                  width={540}
                  height={675}
                  style={{ width: '100%', height: 'auto', display: 'block' }}
                />
                <figcaption
                  style={{
                    padding: '9px 12px',
                    fontSize: 12,
                    color: 'var(--text-secondary)',
                  }}
                >
                  Shared by <strong>{photo.customerFirstName}</strong>
                </figcaption>
              </figure>
            ))}
          </div>
        )}

        {reviews.length > 0 && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
              gap: 16,
            }}
          >
            {reviews.map(review => (
              <article
                key={review.id}
                style={{
                  background: '#ffffff',
                  border: '1px solid var(--border)',
                  borderRadius: 16,
                  padding: '18px 20px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: 8,
                    fontSize: 13,
                  }}
                >
                  <strong>{review.customerFirstName}</strong>
                  <span style={{ color: '#d97706', fontWeight: 700 }}>
                    {review.overallRating}/5 ★
                  </span>
                </div>
                {review.highlight && (
                  <p style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--green-dark)', margin: '0 0 6px' }}>
                    {review.highlight}
                  </p>
                )}
                <p style={{ fontSize: 14, lineHeight: 1.55, color: 'var(--text-secondary)', margin: 0 }}>
                  {review.comment}
                </p>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
