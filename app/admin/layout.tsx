'use client'
import { useEffect, useState } from 'react'
import { SessionProvider, signOut, useSession } from 'next-auth/react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import styles from './admin-shell.module.css'

const NAV = [
  { href: '/admin', label: 'Dashboard' },
  { href: '/admin/trips', label: 'Trips' },
  { href: '/admin/experiences', label: 'Experiences' },
  { href: '/admin/bookings', label: 'Bookings' },
  { href: '/admin/feedback', label: 'Feedback' },
  { href: '/admin/users', label: 'Users' },
]

function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const { data: session } = useSession()
  const [menuOpen, setMenuOpen] = useState(false)
  const builderPage = /^\/admin\/trips\/(?:new|[^/]+\/(?:edit|preview))$/.test(pathname)

  useEffect(() => {
    if (!menuOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [menuOpen])

  if (pathname === '/admin/login') return <>{children}</>

  const role = (session?.user as { role?: string } | undefined)?.role
  const visibleNav = NAV.filter(
    item => !['/admin/bookings', '/admin/feedback', '/admin/users'].includes(item.href) || role === 'admin',
  )

  return (
    <div className={`${styles.shell} ${builderPage ? styles.builderShell : ''}`}>
      {menuOpen && (
        <div
          className={styles.backdrop}
          aria-hidden="true"
          onClick={() => setMenuOpen(false)}
        />
      )}

      {/* Sidebar (persistent on desktop, slide-over drawer on tablet/mobile) */}
      <aside
        id="admin-sidebar-nav"
        className={`${styles.sidebar} ${menuOpen ? styles.sidebarOpen : ''}`}
      >
        <div className={styles.brandRow}>
          <div>
            <div style={{ fontFamily: 'var(--font-playfair)', fontSize: 20, fontWeight: 700, color: '#fff' }}>
              Stay<span style={{ color: '#6ee7b7' }}>Local</span>
            </div>
            <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.45)', marginTop: 2 }}>Admin Panel</p>
          </div>
          <button
            type="button"
            className={styles.closeDrawerBtn}
            aria-label="Close navigation menu"
            onClick={() => setMenuOpen(false)}
          >
            ✕
          </button>
        </div>

        <nav className={styles.navList} aria-label="Admin sections">
          {visibleNav.map(item => {
            const active = pathname === item.href || (item.href !== '/admin' && pathname.startsWith(item.href))
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className={`${styles.navLink} ${active ? styles.navLinkActive : ''}`}
              >
                {item.label}
              </Link>
            )
          })}
        </nav>

        <div className={styles.accountBox}>
          <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.65)', marginBottom: 2 }}>{session?.user?.name}</p>
          <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.45)', marginBottom: 12, overflowWrap: 'anywhere' }}>
            {session?.user?.email}
          </p>
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: '/admin/login' })}
            style={{
              fontSize: 12,
              color: 'rgba(255,255,255,0.75)',
              background: 'none',
              border: '1px solid rgba(255,255,255,0.25)',
              borderRadius: 8,
              padding: '7px 12px',
              cursor: 'pointer',
              width: '100%',
            }}
          >
            Sign out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className={styles.mainWrap}>
        <header className={styles.topHeader}>
          <div className={styles.mobileBrandGroup}>
            <button
              type="button"
              className={styles.menuBtn}
              aria-expanded={menuOpen}
              aria-controls="admin-sidebar-nav"
              onClick={() => setMenuOpen(prev => !prev)}
            >
              <span aria-hidden>☰</span>
              <span>Menu</span>
            </button>
            <span style={{ fontFamily: 'var(--font-playfair)', fontSize: 18, fontWeight: 700, color: '#0d3d2e' }}>
              Stay<span style={{ color: '#1D9E75' }}>Local</span>
            </span>
          </div>

          <Link
            href="/"
            target="_blank"
            style={{ fontSize: 13, color: 'var(--green)', textDecoration: 'none', fontWeight: 600, marginLeft: 'auto' }}
          >
            View Site →
          </Link>
        </header>

        {/* Quick tab bar for tablet & phone */}
        <nav className={styles.mobileTabs} aria-label="Admin quick tabs">
          {visibleNav.map(item => {
            const active = pathname === item.href || (item.href !== '/admin' && pathname.startsWith(item.href))
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`${styles.mobileTabLink} ${active ? styles.mobileTabLinkActive : ''}`}
              >
                {item.label}
              </Link>
            )
          })}
        </nav>

        <main className={styles.content}>{children}</main>
      </div>
    </div>
  )
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <AdminShell>{children}</AdminShell>
    </SessionProvider>
  )
}
