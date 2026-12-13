'use client'
import Link from 'next/link'

// Visible navigation independent of the optional welcome dialog.
export default function DiscoveryLinks() {
  const links = [
    { href: '/treks', label: 'Treks', sub: 'Himalayan trails' },
    { href: '/tours', label: 'Tours', sub: 'Curated journeys' },
    { href: '/adventures', label: 'Adventures', sub: 'Independent activities' },
    { href: '/trips', label: 'All trips', sub: 'Browse everything' },
  ]
  return (
    <>
      <style>{`
        .disco-link { opacity: 1; transition: opacity .2s ease; }
        .disco-link:hover { opacity: 0.6; }
      `}</style>
      <nav aria-label="Explore journeys" style={{
        display: 'flex', justifyContent: 'center', flexWrap: 'wrap',
        gap: '1px', padding: '32px 20px 20px',
      }}>
        {links.map(({ href, label, sub }, i) => (
          <Link
            key={href}
            href={href}
            className="disco-link"
            style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center',
              gap: 3, padding: '14px 32px', textDecoration: 'none',
              borderRight: i < links.length - 1 ? '1px solid #e0ddd7' : 'none',
            }}
          >
            <span style={{ fontSize: 15, fontWeight: 700, color: '#1a1a1a', letterSpacing: '-0.01em' }}>
              {label}
            </span>
            <span style={{ fontSize: 11.5, color: '#8a8070', letterSpacing: '0.03em' }}>
              {sub}
            </span>
          </Link>
        ))}
      </nav>
    </>
  )
}
