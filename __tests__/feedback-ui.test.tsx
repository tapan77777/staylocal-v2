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

describe('FeedbackExperience UI & Keepsake Studio demo', () => {
  afterEach(() => {
    cleanup()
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
    expect(screen.queryByLabelText(/5\. Share your review/i)).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Expired link' }))
    expect(screen.getByRole('heading', { name: /This feedback link has expired\./i })).toBeTruthy()
    expect(screen.queryByLabelText(/5\. Share your review/i)).toBeNull()
  })

  it('renders all 6 questions, keeps consent unchecked, validates question 5, and allows submitting with 0 photos', () => {
    render(<FeedbackExperience />)

    expect(screen.getByRole('radiogroup', { name: 'Overall rating' })).toBeTruthy()
    expect(screen.getByRole('radiogroup', { name: 'Guide, crew & host support' })).toBeTruthy()
    expect(screen.getByRole('radiogroup', { name: 'Safety, equipment & stays' })).toBeTruthy()
    expect(screen.getByRole('radiogroup', { name: 'Itinerary pacing & value' })).toBeTruthy()
    expect(screen.getByRole('radiogroup', { name: 'Pre-trip support rating' })).toBeTruthy()
    expect(screen.getByLabelText(/4\. What was the most memorable highlight/i)).toBeTruthy()
    const reviewTextarea = screen.getByLabelText(/5\. Share your review/i)
    expect(reviewTextarea).toBeTruthy()
    expect(screen.getByRole('radio', { name: 'Yes, definitely' })).toBeTruthy()

    const reviewConsent = screen.getByLabelText(/Yes, StayLocal may display my first name/i) as HTMLInputElement
    const studio = screen.getByRole('complementary')
    const photoConsent = within(studio).getByLabelText(
      /Yes, these uploaded photos can be featured on StayLocal pages/i,
    ) as HTMLInputElement
    expect(reviewConsent.checked).toBe(false)
    expect(photoConsent.checked).toBe(false)

    // Validation rejects short review (< 10 chars)
    fireEvent.change(reviewTextarea, { target: { value: 'Too short' } })
    fireEvent.click(screen.getByRole('button', { name: /Submit Feedback →/i }))
    expect(screen.getByRole('alert').textContent).toContain('10+ characters')

    // Valid review with 0 optional photos succeeds
    fireEvent.change(reviewTextarea, {
      target: { value: 'Smooth river rafting session with super attentive guides.' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Submit Feedback →/i }))

    expect(screen.getByText('Feedback recorded (Demo)')).toBeTruthy()
    expect(screen.getByText(/No photos were attached \(optional\)/i)).toBeTruthy()
  })

  it('supports adding a sample photo, switching all 3 temporary frames, and renders the Share Hub without hardcoded handles', async () => {
    render(<FeedbackExperience />)

    fireEvent.click(screen.getByRole('button', { name: /\+ Try with sample journey photo/i }))

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /\+ Try with sample journey photo \(1\/4\)/i })).toBeTruthy()
    })

    const templateGroup = screen.getByRole('radiogroup', { name: 'Keepsake template' })
    expect(templateGroup).toBeTruthy()

    fireEvent.click(screen.getByRole('radio', { name: /Polaroid Story/i }))
    fireEvent.click(screen.getByRole('radio', { name: /Summit Frame/i }))
    fireEvent.click(screen.getByRole('radio', { name: /Emerald Stamp/i }))

    // Verify Keepsake Studio itself exposes download + Instagram (default), Facebook, and WhatsApp share buttons before submit
    const studio = screen.getByRole('complementary')
    expect(within(studio).getByRole('button', { name: /Download Keepsake \(JPEG\)/i })).toBeTruthy()
    expect(within(studio).queryByRole('button', { name: /Share card on device/i })).toBeNull()
    expect(within(studio).queryByRole('button', { name: /Copy Caption/i })).toBeNull()
    expect(within(studio).queryByRole('link', { name: /LinkedIn/i })).toBeNull()
    expect(within(studio).queryByRole('link', { name: /Share on X/i })).toBeNull()

    const studioSocialGroup = within(studio).getByRole('group', { name: /Share keepsake on social platforms/i })
    const firstSocialControl = studioSocialGroup.firstElementChild
    expect(firstSocialControl?.textContent).toContain('Instagram')
    expect(firstSocialControl?.textContent).toContain('Default')
    expect(within(studio).getByRole('link', { name: /Share on Facebook/i })).toBeTruthy()
    expect(within(studio).getByRole('link', { name: /Share on WhatsApp/i })).toBeTruthy()

    // Clicking Share on Instagram copies caption & displays @stay_local_now paste cue
    fireEvent.click(within(studio).getByRole('button', { name: /Share on Instagram/i }))
    await waitFor(() => {
      expect(within(studio).getByRole('status').textContent).toContain('paste @stay_local_now')
    })

    fireEvent.change(screen.getByLabelText(/5\. Share your review/i), {
      target: { value: 'Everything from pickup to rapids felt well organized.' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Submit Feedback & View Keepsakes →/i }))

    expect(screen.getByText('Share your travel keepsake')).toBeTruthy()
    expect(screen.getByRole('button', { name: /Download JPEG/i })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Share card on device/i })).toBeNull()
    expect(screen.queryByRole('button', { name: /Copy Caption/i })).toBeNull()
    expect(screen.queryByRole('link', { name: /LinkedIn/i })).toBeNull()
    expect(screen.queryByRole('link', { name: /Share on X/i })).toBeNull()
    expect(screen.getByRole('button', { name: /Share on Instagram/i })).toBeTruthy()
    expect(screen.getByRole('link', { name: /Share on Facebook/i })).toBeTruthy()
    expect(screen.getByRole('link', { name: /Share on WhatsApp/i })).toBeTruthy()

    // Verify official Instagram handle @stay_local_now is included in the Share Hub & WhatsApp intent
    const renderedText = document.body.textContent || ''
    expect(renderedText).toContain('@stay_local_now')
    const waHref = screen.getByRole('link', { name: /Share on WhatsApp/i }).getAttribute('href') || ''
    expect(decodeURIComponent(waHref)).toContain('@stay_local_now')
  })
})
