// @vitest-environment jsdom
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'

import ActivityListing from '@/components/activities/ActivityListing'
import ActivityDetail from '@/components/activities/ActivityDetail'
import ActivityOptionsEditor from '@/components/admin/ActivityOptionsEditor'
import ActivityBuilder from '@/components/admin/ActivityBuilder'
import { PREVIEW_ACTIVITIES } from '@/lib/activities/preview-data'
import {
  activityOptionSchema,
  filterActivities,
  type PrivateActivityPricing,
} from '@/lib/activities/schema'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/adventures',
}))

afterEach(cleanup)

describe('Adventure listing & filtering', () => {
  it('renders hero, categories, standalone cards, and supports search & type filtering', () => {
    render(<ActivityListing activities={PREVIEW_ACTIVITIES} />)
    expect(screen.getByRole('heading', { name: 'Life begins beyond your comfort zone.' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: "What's your kind of adventure?" })).toBeTruthy()
    expect(screen.getByText('White Water Rafting')).toBeTruthy()
    expect(screen.getByText('83m Himalayan Bungee Jump')).toBeTruthy()
    expect(screen.getByText('Havelock Reef Scuba Diving')).toBeTruthy()
    expect(screen.getByText('Bookable on its own · No tour needed')).toBeTruthy()

    const byType = filterActivities(PREVIEW_ACTIVITIES, { type: 'Paragliding' })
    expect(byType).toHaveLength(1)
    expect(byType[0].slug).toBe('bir-billing-paragliding')

    const bySearch = filterActivities(PREVIEW_ACTIVITIES, { q: 'havelock' })
    expect(bySearch).toHaveLength(2)
  })
})

describe('Adventure detail & independent booking card', () => {
  it('renders split hero, spec tiles, experience steps, and updates total via option cards & stepper', () => {
    const rafting = PREVIEW_ACTIVITIES[0]
    render(<ActivityDetail activity={rafting} />)

    expect(screen.getByRole('heading', { name: rafting.title })).toBeTruthy()
    expect(screen.getByText('Gear fit & paddle briefing')).toBeTruthy()
    expect(screen.getByText('Not permitted if you have:')).toBeTruthy()
    expect(screen.getByText('Estimated Total')).toBeTruthy()

    // Default: 2 participants × ₹800 = ₹1,600
    expect(screen.getByTestId('participants-count').textContent).toBe('2')
    expect(screen.getByText('₹1,600')).toBeTruthy()

    // Increase participants to 3 -> 3 × ₹800 = ₹2,400
    fireEvent.click(screen.getByRole('button', { name: 'Increase participants' }))
    expect(screen.getByTestId('participants-count').textContent).toBe('3')
    expect(screen.getByText('₹2,400')).toBeTruthy()

    // Switch option to 16 km Classic Rafting (₹1,200) -> 3 × ₹1,200 = ₹3,600
    fireEvent.click(screen.getByText('16 km - Classic Rafting'))
    expect(screen.getByText('₹3,600')).toBeTruthy()
  })

  it('shows WhatsApp-only path when enquiryOnly is enabled', () => {
    const enquiryOnlyActivity = {
      ...PREVIEW_ACTIVITIES[0],
      content: { ...PREVIEW_ACTIVITIES[0].content, enquiryOnly: true },
    }
    render(<ActivityDetail activity={enquiryOnlyActivity} />)
    expect(screen.getByRole('link', { name: /Check Availability on WhatsApp/ })).toBeTruthy()
    expect(screen.queryByTestId('participants-count')).toBeNull()
  })
})

describe('Adventure Admin Studio & options pricing', () => {
  it('clears public confirmation on price edits and computes operator margin privately', () => {
    function Editor() {
      const [options, setOptions] = useState([
        activityOptionSchema.parse({
          key: 'jump-only',
          label: 'Jump Only',
          summary: '1–2 hours · Extreme',
          status: 'published',
          sellingPrice: 3500,
          priceVerified: true,
        }),
      ])
      const [costs, setCosts] = useState<PrivateActivityPricing>([
        { optionKey: 'jump-only', operatorNetRate: 2200 },
      ])
      return (
        <ActivityOptionsEditor
          options={options}
          costs={costs}
          savedKeys={[]}
          onChange={(next, privateCosts) => {
            setOptions(next)
            setCosts(privateCosts)
          }}
        />
      )
    }

    render(<Editor />)
    expect(screen.getByText('Margin: ₹1,300 per person')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Public selling price / person (INR)'), {
      target: { value: '3800' },
    })
    expect((screen.getByLabelText('This public selling price is confirmed.') as HTMLInputElement).checked).toBe(false)
    expect(screen.getByText('Margin: ₹1,600 per person')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Remove unsaved option' }))
    expect(screen.queryByLabelText('Public selling price / person (INR)')).toBeNull()
  })

  it('completes publication review check inside ActivityBuilder', () => {
    const sample = PREVIEW_ACTIVITIES[0]
    render(
      <ActivityBuilder
        initial={{
          ...sample,
          content: { ...sample.content, previewOnly: false },
          privatePricing: [],
        }}
        writeEnabled
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: /FAQs, SEO & review/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Review complete' }))
    expect(
      (screen.getByRole('checkbox', { name: /I reviewed the eligibility limits/ }) as HTMLInputElement).checked,
    ).toBe(true)
    expect(screen.getByRole('status').textContent).toContain('Review complete')
  })
})
