import type { Metadata } from 'next'

import Footer from '@/components/Footer'
import Navbar from '@/components/Navbar'
import FeedbackExperience from '@/components/feedback/FeedbackExperience'
import { brand } from '@/lib/config'
import { feedbackSystemEnabled } from '@/lib/feedback/flags'
import { resolveInviteByToken } from '@/lib/feedback/store'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: `Share Your Experience | ${brand.name}`,
  description: `Tell us about your recent ${brand.name} journey and optionally create a travel keepsake card.`,
  robots: { index: false, follow: false },
}

type FeedbackPageProps = {
  searchParams: Promise<{ token?: string; demo?: string }>
}

export default async function FeedbackPage({ searchParams }: FeedbackPageProps) {
  const { token, demo } = await searchParams
  const rawToken = typeof token === 'string' ? token.trim() : ''

  let content: React.ReactNode

  if (rawToken) {
    if (!feedbackSystemEnabled()) {
      content = <FeedbackExperience mode="live" initialState="invalid" />
    } else {
      const resolved = await resolveInviteByToken(rawToken)
      if (resolved.state === 'valid') {
        content = (
          <FeedbackExperience
            key={rawToken}
            mode="live"
            liveToken={rawToken}
            initialState="valid"
            liveContext={resolved.invite}
          />
        )
      } else if (resolved.state === 'used') {
        content = (
          <FeedbackExperience
            key={rawToken}
            mode="live"
            initialState="used"
            existingShareId={resolved.shareId}
            liveContext={{
              productKind: 'TOUR',
              productLabel: 'Completed Trip',
              tripTitle: resolved.tripTitle,
              location: '',
              customerFirstName: resolved.customerFirstName,
              completedDateLabel: '',
              samplePhotoSrc: '',
            }}
          />
        )
      } else if (resolved.state === 'expired') {
        content = (
          <FeedbackExperience
            mode="live"
            initialState="expired"
            liveContext={{
              productKind: 'TOUR',
              productLabel: 'Completed Trip',
              tripTitle: resolved.tripTitle,
              location: '',
              customerFirstName: resolved.customerFirstName,
              completedDateLabel: '',
              samplePhotoSrc: '',
            }}
          />
        )
      } else {
        content = <FeedbackExperience mode="live" initialState="invalid" />
      }
    }
  } else if (process.env.NODE_ENV === 'production' && demo !== '1' && feedbackSystemEnabled()) {
    content = <FeedbackExperience mode="live" initialState="invalid" />
  } else {
    content = <FeedbackExperience key={demo || 'demo'} mode="demo" />
  }

  return (
    <>
      <Navbar />
      <main id="main-content">{content}</main>
      <Footer />
    </>
  )
}
