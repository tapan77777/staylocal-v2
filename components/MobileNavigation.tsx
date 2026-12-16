'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { waLink } from '@/lib/config'
import s from './MobileNavigation.module.css'

const items = [
  { label: 'Home', target: 'home', icon: 'M3 10 12 3l9 7v9a2 2 0 0 1-2 2h-4v-7H9v7H5a2 2 0 0 1-2-2z' },
  { label: 'Explore', target: 'explore', icon: 'M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0M16.5 7.5l-3 6-6 3 3-6z' },
  { label: 'Plan Trip', target: 'enquiry', icon: 'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2M7 3v4m10-4v4M3 10h18M9 15.5l2 2 4-4' },
  { label: 'Chat', target: 'chat', icon: 'M4.3 17.1a9.5 9.5 0 1 1 3 2.9L3 21.2zM8 12h.1m3.85 0h.1m3.85 0h.1' },
]

export default function MobileNavigation() {
  const pathname = usePathname()
  const [section, setSection] = useState('home')
  const isAdmin = pathname === '/admin' || pathname.startsWith('/admin/')
  const active = pathname === '/' ? section : pathname === '/contact' ? 'enquiry'
    : /^\/(treks|adventures|tours|trips?)(\/|$)/.test(pathname) ? 'explore' : ''

  useEffect(() => {
    if (pathname !== '/') return
    let frame = 0
    const update = () => {
      frame = 0
      const line = Math.max(90, window.innerHeight * 0.3)
      const reached = (id: string) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) <= line
      const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2
      setSection(atEnd || reached('enquiry') ? 'enquiry' : reached('explore') ? 'explore' : 'home')
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update) }
    const observer = new ResizeObserver(schedule)
    observer.observe(document.body)
    schedule()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    window.addEventListener('pageshow', schedule)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      window.removeEventListener('pageshow', schedule)
    }
  }, [pathname])

  if (isAdmin) return null
  return (
    <nav className={s.bar} aria-label="Quick links" data-travel-nav>
      {items.map(({ label, target, icon }) => (
        <a key={target} aria-current={target === active ? 'location' : undefined}
          href={target === 'chat' ? waLink('Hi StayLocal! I’d like help planning a trip.') : `/#${target}`}>
          <span><svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" fill="none" aria-hidden="true"><path d={icon} /></svg></span>
          {label}
        </a>
      ))}
    </nav>
  )
}
