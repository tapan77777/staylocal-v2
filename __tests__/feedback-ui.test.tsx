// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, cleanup, waitFor, within } from '@testing-library/react'
import FeedbackExperience from '@/components/feedback/FeedbackExperience'

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode; [key: string]: unknown }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}))

function fillStepOneRatingsAndReview(reviewText = 'Smooth river rafting session with super attentive guides.') {
  fireEvent.click(screen.getByRole('radio', { name: 'Overall rating: 5 out of 5' }))
  fireEvent.click(screen.getByRole('radio', { name: 'Guide, crew & host support: 5 out of 5' }))
  fireEvent.click(screen.getByRole('radio', { name: 'Safety, equipment & stays: 4 out of 5' }))
  fireEvent.click(screen.getByRole('radio', { name: 'Itinerary pacing & value: 5 out of 5' }))
  fireEvent.click(screen.getByRole('radio', { name: 'Pre-trip booking & WhatsApp support: 5 out of 5' }))
  fireEvent.change(screen.getByLabelText(/4\. Share your review/i), { target: { value: reviewText } })
}

describe('FeedbackExperience UI & Keepsake Studio demo', () => {
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('switches demo booking context (Adventure, Trek, Tour) and invite states cleanly', () => {
    render(<FeedbackExperience />)

    expect(screen.getByRole('heading', { name: /White Water Rafting/i })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Trek' }))
    expect(screen.getByRole('heading', { name: /Kedarkantha Winter Trek/i })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Tour' }))
    expect(screen.getByRole('heading', { name: /Andaman Island Hopping/i })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Already submitted' }))
    expect(screen.getByRole('heading', { name: /Thank you again, Rohan!/i })).toBeTruthy()
    expect(screen.queryByLabelText(/4\. Share your review/i)).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Expired link' }))
    expect(screen.getByRole('heading', { name: /This feedback link has expired\./i })).toBeTruthy()
    expect(screen.queryByLabelText(/4\. Share your review/i)).toBeNull()
  })

  it('defaults all stars to 0, removes highlight question, converts Q3 to stars, validates, supports Skip Keepsake, and resets stars to 0', () => {
    render(<FeedbackExperience />)

    // Highlight question removed completely
    expect(screen.queryByLabelText(/memorable highlight/i)).toBeNull()

    // All 5 star groups start at 0 selected stars
    const ratingGroups = [
      'Overall rating',
      'Guide, crew & host support',
      'Safety, equipment & stays',
      'Itinerary pacing & value',
      'Pre-trip booking & WhatsApp support',
    ]
    for (const groupName of ratingGroups) {
      const group = screen.getByRole('radiogroup', { name: groupName })
      const checkedStars = within(group).queryAllByRole('radio', { checked: true })
      expect(checkedStars).toHaveLength(0)
    }

    const reviewConsent = screen.getByLabelText(/Yes, StayLocal may display my first name/i) as HTMLInputElement
    expect(reviewConsent.checked).toBe(false)

    // Validation requires selecting stars first
    fireEvent.change(screen.getByLabelText(/4\. Share your review/i), {
      target: { value: 'Smooth river rafting session with super attentive guides.' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Submit Feedback →/i }))
    expect(screen.getByRole('alert').textContent).toContain('1–5 star rating')

    // Submit Step 1 cleanly with 0 characters in Q4 (optional review, max 2000) -> arrives at Step 2 Optional Keepsake Studio
    const reviewBox = screen.getByLabelText(/4\. Share your review/i) as HTMLTextAreaElement
    expect(reviewBox.maxLength).toBe(2000)
    expect(reviewBox.required).toBe(false)
    fillStepOneRatingsAndReview('')
    fireEvent.click(screen.getByRole('button', { name: /Submit Feedback →/i }))
    expect(screen.getByText(/✓ Feedback Saved · Optional Keepsake Studio/i)).toBeTruthy()

    // Skip Keepsake Studio -> arrives at Final Thank You screen
    fireEvent.click(screen.getByRole('button', { name: /^Skip Keepsake →$/i }))
    expect(screen.getByText('Feedback recorded (Demo)')).toBeTruthy()
    expect(screen.getByText(/No keepsake photos were attached \(optional\)/i)).toBeTruthy()

    // Resetting / new demo resets all stars back to 0
    fireEvent.click(screen.getByRole('button', { name: /← Edit Demo Response/i }))
    for (const groupName of ratingGroups) {
      const group = screen.getByRole('radiogroup', { name: groupName })
      expect(within(group).queryAllByRole('radio', { checked: true })).toHaveLength(0)
    }
  })

  it('transitions from Step 1 to Step 2 Keepsake Studio, tests 3 frames + Instagram + WhatsApp share, and saves to Share Hub', async () => {
    const shareSpy = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'canShare', { value: () => true, configurable: true })
    Object.defineProperty(navigator, 'share', { value: shareSpy, configurable: true })
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        blob: async () => new Blob(['jpeg-bytes'], { type: 'image/jpeg' }),
      }),
    )

    render(<FeedbackExperience />)

    fillStepOneRatingsAndReview('Everything from pickup to rapids felt well organized.')
    fireEvent.click(screen.getByRole('button', { name: /Submit Feedback →/i }))

    const studio = screen.getByRole('complementary')
    const photoConsent = within(studio).getByLabelText(
      /Yes, these uploaded photos can be featured on StayLocal pages/i,
    ) as HTMLInputElement
    expect(photoConsent.checked).toBe(false)

    fireEvent.click(within(studio).getByRole('button', { name: /\+ Try with sample journey photo/i }))
    await waitFor(() => {
      expect(within(studio).getByRole('button', { name: /\+ Try with sample journey photo \(1\/4\)/i })).toBeTruthy()
    })

    fireEvent.click(within(studio).getByRole('radio', { name: /Polaroid Story/i }))
    fireEvent.click(within(studio).getByRole('radio', { name: /Summit Frame/i }))
    fireEvent.click(within(studio).getByRole('radio', { name: /Emerald Stamp/i }))

    expect(within(studio).getByRole('button', { name: /Download Keepsake \(JPEG\)/i })).toBeTruthy()
    expect(within(studio).queryByRole('button', { name: /Share card on device/i })).toBeNull()
    expect(within(studio).queryByRole('button', { name: /Copy Caption/i })).toBeNull()

    const studioSocialGroup = within(studio).getByRole('group', { name: /Share keepsake on social platforms/i })
    expect(studioSocialGroup.firstElementChild?.textContent).toContain('Instagram')
    expect(studioSocialGroup.firstElementChild?.textContent).toContain('Default')
    expect(within(studio).getByRole('link', { name: /Share on Facebook/i })).toBeTruthy()
    const waBtn = within(studio).getByRole('button', { name: /Share on WhatsApp/i })
    expect(waBtn).toBeTruthy()

    // Clicking WhatsApp attaches the actual generated keepsake JPEG via Web Share files API
    fireEvent.click(waBtn)
    await waitFor(() => {
      expect(shareSpy).toHaveBeenCalledTimes(1)
    })
    expect(shareSpy.mock.calls[0][0].files?.[0]).toBeInstanceOf(File)

    // Clicking Instagram copies @stay_local_now & opens mobile share sheet with paste cue
    fireEvent.click(within(studio).getByRole('button', { name: /Share on Instagram/i }))
    await waitFor(() => {
      expect(within(studio).getByRole('status').textContent).toContain('paste @stay_local_now')
    })

    // Save Keepsakes & Finish moves to Final Share Hub
    fireEvent.click(screen.getByRole('button', { name: /Save Keepsakes & Finish →/i }))
    expect(screen.getByText('Share your travel keepsake')).toBeTruthy()
    expect(document.body.textContent || '').toContain('@stay_local_now')
  })
})
