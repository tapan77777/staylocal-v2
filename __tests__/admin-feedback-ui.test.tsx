// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import AdminFeedbackManager, { type AdminFeedbackItem } from '@/components/admin/AdminFeedbackManager'

const ITEMS: AdminFeedbackItem[] = [
  {
    id: 'fb-trek-1',
    shareId: 'sh-1',
    productKind: 'TREK',
    customerFirstName: 'Priya',
    overallRating: 5,
    guideRating: 5,
    safetyRating: 5,
    pacingRating: 4,
    communication: '5/5',
    highlight: '',
    comment: 'Snow trail and guide team were brilliant.',
    recommend: 'Yes, definitely',
    consentPublishReview: true,
    consentFeaturePhotos: true,
    status: 'active',
    createdAt: '2026-12-20T10:00:00Z',
    tripTitle: 'Kedarkantha Trek',
    tripLocation: 'Sankri',
    customerEmail: 'priya@example.com',
    photos: [
      {
        id: 'ph-1',
        cloudinaryUrl: 'https://res.cloudinary.com/demo/image/upload/v1/trek-card.jpg',
        templateKey: 'emerald-stamp',
        tagline: 'Beyond the Ordinary',
        showcased: false,
      },
    ],
  },
  {
    id: 'fb-adv-1',
    shareId: 'sh-2',
    productKind: 'ACTIVITY',
    customerFirstName: 'Aarav',
    overallRating: 4,
    guideRating: 4,
    safetyRating: 5,
    pacingRating: 4,
    communication: '4/5',
    highlight: '',
    comment: 'Thrilling rapids in Rishikesh.',
    recommend: 'Yes, definitely',
    consentPublishReview: false,
    consentFeaturePhotos: false,
    status: 'active',
    createdAt: '2026-12-21T10:00:00Z',
    tripTitle: 'White Water Rafting',
    tripLocation: 'Rishikesh',
    customerEmail: 'aarav@example.com',
    photos: [],
  },
]

describe('AdminFeedbackManager sub-tabs, search, and View Keepsakes dropdown', () => {
  afterEach(() => {
    cleanup()
  })

  it('filters by Trek/Tour/Adventure sub-tabs, search query, and toggles keepsakes dropdown', () => {
    render(<AdminFeedbackManager initialItems={ITEMS} />)

    // Keepsake images stay collapsed initially behind View Keepsakes button
    expect(screen.queryByRole('button', { name: /Showcase on StayLocal/i })).toBeNull()

    // Switch to Adventures sub-tab -> hides Trek feedback
    fireEvent.click(screen.getByRole('tab', { name: /Adventures \(1\)/i }))
    expect(screen.getByText('White Water Rafting')).toBeTruthy()
    expect(screen.queryByText('Kedarkantha Trek')).toBeNull()

    // Switch to Treks sub-tab and expand View Keepsakes dropdown
    fireEvent.click(screen.getByRole('tab', { name: /Treks \(1\)/i }))
    expect(screen.getByText('Kedarkantha Trek')).toBeTruthy()

    const toggleBtn = screen.getByRole('button', { name: /View Keepsakes \(1\)/i })
    expect(toggleBtn.getAttribute('aria-expanded')).toBe('false')
    fireEvent.click(toggleBtn)
    expect(toggleBtn.getAttribute('aria-expanded')).toBe('true')
    expect(screen.getByRole('button', { name: /Showcase on StayLocal/i })).toBeTruthy()
    expect(screen.getByRole('link', { name: /Save for @stay_local_now/i })).toBeTruthy()

    // Search filters across feedback entries
    fireEvent.click(screen.getByRole('tab', { name: /All Feedback \(2\)/i }))
    const searchInput = screen.getByRole('searchbox', { name: /Search feedback/i })
    fireEvent.change(searchInput, { target: { value: 'Rishikesh' } })
    expect(screen.getByText('White Water Rafting')).toBeTruthy()
    expect(screen.queryByText('Kedarkantha Trek')).toBeNull()
  })
})
