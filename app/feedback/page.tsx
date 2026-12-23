import type { Metadata } from 'next'

import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import FeedbackExperience from '@/components/feedback/FeedbackExperience'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Share Your Feedback — StayLocal',
  description: 'Share feedback on your StayLocal trek, tour, or adventure and create an optional branded travel keepsake.',
  robots: { index: false, follow: false },
}

export default function FeedbackPage() {
  return (
    <>
      <Navbar />
      <main id="main-content">
        <FeedbackExperience />
      </main>
      <Footer />
    </>
  )
}
