// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { usePathname } from 'next/navigation'
import MobileNavigation from '@/components/MobileNavigation'
import { brand } from '@/lib/config'

vi.mock('next/navigation', () => ({ usePathname: vi.fn() }))
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('Customer navigation', () => {
  it.each(['/admin', '/admin/login', '/admin/trips/42/edit'])('excludes %s', path => {
    vi.mocked(usePathname).mockReturnValue(path)
    render(<MobileNavigation />)
    expect(screen.queryByRole('navigation')).toBeNull()
  })

  it.each(['/treks/ridge', '/tours', '/trip/valley', '/trips', '/adventures/dive'])('returns to homepage sections from %s', path => {
    vi.mocked(usePathname).mockReturnValue(path)
    render(<MobileNavigation />)
    const links = screen.getAllByRole('link')
    expect(links.map(a => a.textContent)).toEqual(['Home', 'Explore', 'Plan Trip', 'Chat'])
    expect(links.slice(0, 3).map(a => a.getAttribute('href'))).toEqual(['/#home', '/#explore', '/#enquiry'])
    expect(links[3].getAttribute('href')).toMatch(`https://wa.me/${brand.whatsapp.number}?`)
    expect(screen.getByRole('link', { current: 'location' }).textContent).toBe('Explore')
  })

  it('tracks the visible section in both directions without adding history entries', async () => {
    vi.mocked(usePathname).mockReturnValue('/')
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
    vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(3200)
    render(<><section id="explore" /><section id="enquiry" /><MobileNavigation /></>)
    let offset = 0
    for (const [id, top] of [['explore', 600], ['enquiry', 1800]] as const) {
      vi.spyOn(document.getElementById(id)!, 'getBoundingClientRect').mockImplementation(() => new DOMRect(0, top - offset))
    }
    const length = window.history.length
    for (const [y, label] of [[0, 'Home'], [500, 'Explore'], [1700, 'Plan Trip'], [900, 'Explore'], [0, 'Home']] as const) {
      offset = y
      window.dispatchEvent(new Event('scroll'))
      await waitFor(() => expect(screen.getByRole('link', { current: 'location' }).textContent).toBe(label))
    }
    expect(window.history.length).toBe(length)
  })
})
