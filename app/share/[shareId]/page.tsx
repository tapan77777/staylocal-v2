import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import Footer from '@/components/Footer'
import Navbar from '@/components/Navbar'
import { brand } from '@/lib/config'
import { FEEDBACK_BRANDING } from '@/lib/feedback/branding'
import { cloudinaryOgJpegUrl } from '@/lib/feedback/share-actions'
import { getPublicShareCard } from '@/lib/feedback/store'

export const dynamic = 'force-dynamic'

type SharePageProps = {
  params: Promise<{ shareId: string }>
}

export async function generateMetadata({ params }: SharePageProps): Promise<Metadata> {
  const { shareId } = await params
  const card = await getPublicShareCard(shareId)
  if (!card) {
    return {
      title: `Travel Keepsake | ${brand.name}`,
      robots: { index: false, follow: false },
    }
  }

  const title = `${card.customerFirstName}'s ${card.tripTitle} Keepsake | ${brand.name}`
  const description =
    card.highlight ||
    `${card.overallRating}/5 ★ ${card.tripTitle} in ${card.tripLocation} with ${FEEDBACK_BRANDING.instagramHandle}.`
  const rawPrimaryImage = card.photos[0]?.cloudinaryUrl
  const primaryImage = rawPrimaryImage ? cloudinaryOgJpegUrl(rawPrimaryImage) : undefined

  return {
    title,
    description,
    robots: { index: false, follow: false },
    openGraph: {
      title,
      description,
      url: `${brand.siteUrl}/share/${card.shareId}`,
      type: 'article',
      images: primaryImage
        ? [{ url: primaryImage, width: 1080, height: 1350, type: 'image/jpeg' }]
        : undefined,
    },
    twitter: {
      card: primaryImage ? 'summary_large_image' : 'summary',
      title,
      description,
      images: primaryImage ? [primaryImage] : undefined,
    },
  }
}

export default async function ShareCardPage({ params }: SharePageProps) {
  const { shareId } = await params
  const card = await getPublicShareCard(shareId)
  if (!card) return notFound()

  return (
    <>
      <Navbar />
      <main id="main-content" style={{ background: 'var(--bg)', padding: '36px 20px 64px' }}>
        <div
          style={{
            maxWidth: 880,
            margin: '0 auto',
            background: '#ffffff',
            border: '1px solid var(--border)',
            borderRadius: 20,
            padding: '28px 24px',
            boxShadow: 'var(--shadow-md)',
          }}
        >
          <span
            style={{
              display: 'inline-flex',
              padding: '5px 12px',
              borderRadius: 999,
              background: 'var(--green-light)',
              color: 'var(--green-dark)',
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
            }}
          >
            {brand.name} Travel Keepsake · {card.tripLocation || 'India'}
          </span>

          <h1
            style={{
              fontFamily: 'var(--font-playfair), serif',
              fontSize: 'clamp(26px, 3vw, 34px)',
              fontWeight: 700,
              margin: '12px 0 6px',
              color: 'var(--text-primary)',
            }}
          >
            {card.customerFirstName}&apos;s {card.tripTitle}
          </h1>

          <p style={{ fontSize: 14, color: 'var(--text-secondary)', margin: '0 0 20px' }}>
            Rated <strong>{card.overallRating}/5 ★</strong> · {FEEDBACK_BRANDING.instagramHandle}
          </p>

          {card.photos.length > 0 && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                gap: 16,
                marginBottom: 22,
              }}
            >
              {card.photos.map((photo, index) => (
                <div
                  key={photo.id}
                  style={{
                    borderRadius: 14,
                    overflow: 'hidden',
                    border: '1px solid var(--border)',
                    background: '#072a21',
                  }}
                >
                  <Image
                    src={photo.cloudinaryUrl}
                    alt={`${card.tripTitle} keepsake card ${index + 1}`}
                    width={800}
                    height={1000}
                    style={{ width: '100%', height: 'auto', display: 'block' }}
                  />
                </div>
              ))}
            </div>
          )}

          {card.highlight && (
            <p style={{ fontSize: 15, fontWeight: 600, color: 'var(--green-dark)', margin: '0 0 10px' }}>
              “{card.highlight}”
            </p>
          )}

          {card.comment && (
            <p style={{ fontSize: 15, lineHeight: 1.65, color: 'var(--text-primary)', margin: '0 0 22px' }}>
              {card.comment}
            </p>
          )}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <Link
              href={card.targetPath}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                padding: '11px 20px',
                borderRadius: 12,
                background: 'var(--green)',
                color: '#ffffff',
                fontWeight: 700,
                fontSize: 14,
                textDecoration: 'none',
              }}
            >
              Explore {card.tripTitle} →
            </Link>
            <a
              href={FEEDBACK_BRANDING.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                padding: '11px 18px',
                borderRadius: 12,
                border: '1px solid var(--border)',
                background: '#ffffff',
                color: 'var(--text-primary)',
                fontWeight: 700,
                fontSize: 14,
                textDecoration: 'none',
              }}
            >
              Follow {FEEDBACK_BRANDING.instagramHandle} ↗
            </a>
          </div>
        </div>
      </main>
      <Footer />
    </>
  )
}
