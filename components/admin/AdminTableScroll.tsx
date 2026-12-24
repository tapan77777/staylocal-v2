'use client'
import { useEffect, useRef } from 'react'
import styles from '@/app/admin/admin-shell.module.css'

export default function AdminTableScroll({ children }: { children: React.ReactNode }) {
  const topRef = useRef<HTMLDivElement>(null)
  const spacerRef = useRef<HTMLDivElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)
  const lockRef = useRef<'top' | 'body' | null>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    const top = topRef.current
    const spacer = spacerRef.current
    const body = bodyRef.current
    if (!top || !spacer || !body) return

    const syncDimensions = () => {
      const scrollWidth = body.scrollWidth
      const clientWidth = body.clientWidth
      spacer.style.width = `${scrollWidth}px`
      top.style.display = scrollWidth > clientWidth + 1 ? 'block' : 'none'
    }

    syncDimensions()
    const observer = new ResizeObserver(syncDimensions)
    observer.observe(body)
    if (body.firstElementChild) {
      observer.observe(body.firstElementChild)
    }
    window.addEventListener('resize', syncDimensions)

    return () => {
      observer.disconnect()
      window.removeEventListener('resize', syncDimensions)
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  function lockSource(source: 'top' | 'body') {
    lockRef.current = source
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      lockRef.current = null
    }, 90)
  }

  function handleTopScroll() {
    const top = topRef.current
    const body = bodyRef.current
    if (!top || !body || lockRef.current === 'body') return
    lockSource('top')
    body.scrollLeft = top.scrollLeft
  }

  function handleBodyScroll() {
    const top = topRef.current
    const body = bodyRef.current
    if (!top || !body || lockRef.current === 'top') return
    lockSource('body')
    top.scrollLeft = body.scrollLeft
  }

  return (
    <div>
      <div
        ref={topRef}
        className={styles.topScrollbar}
        onScroll={handleTopScroll}
        aria-label="Horizontal table scroll"
      >
        <div ref={spacerRef} className={styles.topScrollbarSpacer} />
      </div>
      <div ref={bodyRef} className={styles.tableBodyScroll} onScroll={handleBodyScroll}>
        {children}
      </div>
    </div>
  )
}
