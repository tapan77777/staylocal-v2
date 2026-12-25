'use client'
import Image from 'next/image'
import { useState } from 'react'

import styles from '@/app/admin/admin-shell.module.css'
import { FEEDBACK_BRANDING } from '@/lib/feedback/branding'
import { cloudinaryDownloadUrl } from '@/lib/feedback/share-actions'
import AdminSearchInput from './AdminSearchInput'

export interface AdminFeedbackPhotoItem {
  id: string
  cloudinaryUrl: string
  templateKey: string
  tagline: string
  showcased: boolean
}

export interface AdminFeedbackItem {
  id: string
  shareId: string
  productKind: 'TREK' | 'TOUR' | 'ACTIVITY'
  customerFirstName: string
  overallRating: number
  guideRating: number
  safetyRating: number
  pacingRating: number
  communication: string
  highlight: string
  comment: string
  recommend: string
  consentPublishReview: boolean
  consentFeaturePhotos: boolean
  status: string
  createdAt: string
  tripTitle: string
  tripLocation: string
  customerEmail: string
  photos: AdminFeedbackPhotoItem[]
}

const CATEGORY_TABS: Array<{ key: 'ALL' | 'TREK' | 'TOUR' | 'ACTIVITY'; label: string }> = [
  { key: 'ALL', label: 'All Feedback' },
  { key: 'TREK', label: 'Treks' },
  { key: 'TOUR', label: 'Tours' },
  { key: 'ACTIVITY', label: 'Adventures' },
]

function kindBadgeLabel(kind: AdminFeedbackItem['productKind']): string {
  if (kind === 'TREK') return 'Trek'
  if (kind === 'ACTIVITY') return 'Adventure'
  return 'Tour'
}

export default function AdminFeedbackManager({
  initialItems,
}: {
  initialItems: AdminFeedbackItem[]
}) {
  const [items, setItems] = useState<AdminFeedbackItem[]>(initialItems)
  const [categoryTab, setCategoryTab] = useState<'ALL' | 'TREK' | 'TOUR' | 'ACTIVITY'>('ALL')
  const [filter, setFilter] = useState<'all' | 'photo-consent' | 'showcased' | 'hidden'>('all')
  const [query, setQuery] = useState('')
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({})
  const [busyId, setBusyId] = useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [copiedPhotoId, setCopiedPhotoId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const categoryCounts = {
    ALL: items.length,
    TREK: items.filter(i => i.productKind === 'TREK').length,
    TOUR: items.filter(i => i.productKind === 'TOUR').length,
    ACTIVITY: items.filter(i => i.productKind === 'ACTIVITY').length,
  }

  const byCategory =
    categoryTab === 'ALL' ? items : items.filter(item => item.productKind === categoryTab)

  const byStatusFilter = byCategory.filter(item => {
    if (filter === 'photo-consent') return item.consentFeaturePhotos && item.photos.length > 0
    if (filter === 'showcased') return item.photos.some(p => p.showcased)
    if (filter === 'hidden') return item.status === 'hidden'
    return true
  })

  const needle = query.trim().toLowerCase()
  const filtered = needle
    ? byStatusFilter.filter(item =>
        [
          item.tripTitle,
          item.tripLocation,
          item.customerFirstName,
          item.customerEmail,
          item.comment,
          item.recommend,
          kindBadgeLabel(item.productKind),
        ]
          .join(' ')
          .toLowerCase()
          .includes(needle),
      )
    : byStatusFilter

  function toggleKeepsake(id: string) {
    setExpandedIds(prev => ({ ...prev, [id]: !prev[id] }))
  }

  async function copyRepostCaption(photoId: string, customerFirstName: string, tripTitle: string) {
    const text = `Captured on ${tripTitle} by ${customerFirstName} ✨ Travel deeper with ${FEEDBACK_BRANDING.instagramHandle} #StayLocal`
    try {
      await navigator.clipboard.writeText(text)
      setCopiedPhotoId(photoId)
    } catch {
      setCopiedPhotoId(null)
    }
  }

  async function patchFeedback(
    feedbackId: string,
    payload: { status?: 'active' | 'hidden'; photoId?: string; showcased?: boolean },
  ) {
    setBusyId(payload.photoId ?? feedbackId)
    setError(null)
    try {
      const response = await fetch(`/api/admin/feedback/${feedbackId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        setError(data.error || 'Could not update feedback.')
        return
      }
      setItems(prev =>
        prev.map(item => {
          if (item.id !== feedbackId) return item
          return {
            ...item,
            status: data.status ?? item.status,
            photos: Array.isArray(data.photos) ? data.photos : item.photos,
          }
        }),
      )
    } catch {
      setError('Network error while updating feedback.')
    } finally {
      setBusyId(null)
    }
  }

  async function deleteFeedback(feedbackId: string) {
    setBusyId(feedbackId)
    setError(null)
    try {
      const response = await fetch(`/api/admin/feedback/${feedbackId}`, {
        method: 'DELETE',
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        setError(data.error || 'Could not delete feedback.')
        return
      }
      setConfirmDeleteId(null)
      setItems(prev => prev.filter(item => item.id !== feedbackId))
    } catch {
      setError('Network error while deleting feedback.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div>
      {/* Category Sub-tabs: All / Treks / Tours / Adventures */}
      <div className={styles.subTabBar} role="tablist" aria-label="Feedback categories">
        {CATEGORY_TABS.map(tab => {
          const active = categoryTab === tab.key
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setCategoryTab(tab.key)}
              className={`${styles.subTabBtn} ${active ? styles.subTabBtnActive : ''}`}
            >
              {tab.label} ({categoryCounts[tab.key]})
            </button>
          )
        })}
      </div>

      {/* Search Bar */}
      <AdminSearchInput
        value={query}
        onChange={setQuery}
        placeholder="Search feedback by trip, traveller name, email, or review text…"
        label="Search feedback"
        totalCount={byStatusFilter.length}
        filteredCount={filtered.length}
      />

      {/* Secondary Status / Photo Consent Pills */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 18 }}>
        {(
          [
            ['all', 'All Status'],
            ['photo-consent', 'Showcase Eligible Photos'],
            ['showcased', 'Showcased on Site'],
            ['hidden', 'Hidden / Taken Down'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            style={{
              padding: '6px 13px',
              borderRadius: 999,
              border: 'none',
              cursor: 'pointer',
              fontSize: 12.5,
              fontWeight: filter === key ? 700 : 500,
              background: filter === key ? 'var(--green)' : 'var(--bg-muted)',
              color: filter === key ? '#ffffff' : 'var(--text-secondary)',
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {error && (
        <p
          role="alert"
          style={{
            marginBottom: 16,
            padding: '10px 14px',
            borderRadius: 10,
            background: '#fee2e2',
            color: '#991b1b',
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          {error}
        </p>
      )}

      <div style={{ display: 'grid', gap: 16 }}>
        {filtered.map(item => {
          const keepsakeExpanded = Boolean(expandedIds[item.id])

          return (
            <article
              key={item.id}
              style={{
                background: '#ffffff',
                border: '1px solid var(--border)',
                borderRadius: 16,
                padding: '20px',
              }}
            >
              {/* Card Header */}
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 }}>
                <div style={{ minWidth: 0, flex: '1 1 240px' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                    <strong style={{ fontSize: 17 }}>{item.tripTitle}</strong>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        padding: '3px 9px',
                        borderRadius: 999,
                        background: '#eff6ff',
                        color: '#1d4ed8',
                      }}
                    >
                      {kindBadgeLabel(item.productKind)}
                    </span>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        padding: '3px 9px',
                        borderRadius: 999,
                        background: item.status === 'active' ? '#d1fae5' : '#fee2e2',
                        color: item.status === 'active' ? '#065f46' : '#991b1b',
                      }}
                    >
                      {item.status === 'active' ? 'Active' : 'Hidden'}
                    </span>
                  </div>
                  <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', margin: '5px 0 0', overflowWrap: 'anywhere' }}>
                    Submitted by <strong>{item.customerFirstName}</strong>
                    {item.customerEmail ? ` (${item.customerEmail})` : ' (WhatsApp invite)'} ·{' '}
                    {new Date(item.createdAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </p>
                </div>

                {/* Action Bar */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                  <a
                    href={`/share/${item.shareId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      fontSize: 12,
                      fontWeight: 600,
                      padding: '6px 12px',
                      borderRadius: 999,
                      border: '1px solid var(--border)',
                      background: '#ffffff',
                      color: 'var(--text-primary)',
                      textDecoration: 'none',
                    }}
                  >
                    Share Page ↗
                  </a>
                  <button
                    type="button"
                    disabled={busyId === item.id}
                    onClick={() =>
                      void patchFeedback(item.id, {
                        status: item.status === 'active' ? 'hidden' : 'active',
                      })
                    }
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      padding: '6px 13px',
                      borderRadius: 999,
                      border: 'none',
                      cursor: 'pointer',
                      background: item.status === 'active' ? '#fef3c7' : '#d1fae5',
                      color: item.status === 'active' ? '#92400e' : '#065f46',
                    }}
                  >
                    {item.status === 'active' ? 'Take Down / Hide' : 'Restore Active'}
                  </button>
                  {confirmDeleteId !== item.id ? (
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => setConfirmDeleteId(item.id)}
                      style={{
                        fontSize: 12,
                        fontWeight: 700,
                        padding: '6px 13px',
                        borderRadius: 999,
                        border: 'none',
                        cursor: 'pointer',
                        background: '#fee2e2',
                        color: '#991b1b',
                      }}
                    >
                      Delete
                    </button>
                  ) : (
                    <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => void deleteFeedback(item.id)}
                        style={{
                          fontSize: 12,
                          fontWeight: 700,
                          padding: '6px 13px',
                          borderRadius: 999,
                          border: 'none',
                          cursor: 'pointer',
                          background: '#dc2626',
                          color: '#ffffff',
                        }}
                      >
                        Confirm Delete
                      </button>
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => setConfirmDeleteId(null)}
                        style={{
                          fontSize: 12,
                          fontWeight: 600,
                          padding: '6px 12px',
                          borderRadius: 999,
                          border: '1px solid var(--border)',
                          background: '#ffffff',
                          color: 'var(--text-primary)',
                          cursor: 'pointer',
                        }}
                      >
                        Keep
                      </button>
                    </span>
                  )}
                </div>
              </div>

              {/* Clean Structured Ratings Grid */}
              <div className={styles.ratingGrid}>
                <div className={styles.ratingBox}>
                  <span className={styles.ratingBoxLabel}>Overall</span>
                  <span className={styles.ratingBoxValue} style={{ color: '#0d6b50' }}>
                    {item.overallRating} / 5 ★
                  </span>
                </div>
                <div className={styles.ratingBox}>
                  <span className={styles.ratingBoxLabel}>Guide &amp; Crew</span>
                  <span className={styles.ratingBoxValue}>{item.guideRating} / 5 ★</span>
                </div>
                <div className={styles.ratingBox}>
                  <span className={styles.ratingBoxLabel}>Safety &amp; Stays</span>
                  <span className={styles.ratingBoxValue}>{item.safetyRating} / 5 ★</span>
                </div>
                <div className={styles.ratingBox}>
                  <span className={styles.ratingBoxLabel}>Pacing &amp; Value</span>
                  <span className={styles.ratingBoxValue}>{item.pacingRating} / 5 ★</span>
                </div>
                <div className={styles.ratingBox}>
                  <span className={styles.ratingBoxLabel}>Support</span>
                  <span className={styles.ratingBoxValue}>
                    {/^\d\/5$/.test(item.communication) ? `${item.communication} ★` : item.communication}
                  </span>
                </div>
                <div className={styles.ratingBox}>
                  <span className={styles.ratingBoxLabel}>Recommend</span>
                  <span className={styles.ratingBoxValue}>{item.recommend}</span>
                </div>
              </div>

              {/* Structured Review Comment Box */}
              <div className={styles.reviewBox}>
                <span style={{ display: 'block', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: '#0d6b50', marginBottom: 4 }}>
                  Traveller Review
                </span>
                {item.comment ? (
                  <p style={{ fontSize: 14, lineHeight: 1.55, margin: 0, color: '#1a1a1a', overflowWrap: 'anywhere' }}>
                    {item.comment}
                  </p>
                ) : (
                  <p style={{ fontSize: 13, fontStyle: 'italic', margin: 0, color: 'var(--text-muted)' }}>
                    No written review left (star ratings only).
                  </p>
                )}
              </div>

              {/* Consent Badges + View Keepsake Dropdown Trigger */}
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, fontSize: 12 }}>
                  <span
                    style={{
                      padding: '4px 10px',
                      borderRadius: 999,
                      background: item.consentPublishReview ? '#e8f5f0' : '#f3f4f6',
                      color: item.consentPublishReview ? '#0d6b50' : '#6b7280',
                      fontWeight: 600,
                    }}
                  >
                    {item.consentPublishReview ? 'Review public opt-in ✓' : 'Private review only'}
                  </span>
                  <span
                    style={{
                      padding: '4px 10px',
                      borderRadius: 999,
                      background: item.consentFeaturePhotos ? '#e8f5f0' : '#f3f4f6',
                      color: item.consentFeaturePhotos ? '#0d6b50' : '#6b7280',
                      fontWeight: 600,
                    }}
                  >
                    {item.consentFeaturePhotos ? 'Photo showcase opt-in ✓' : 'Photos private only'}
                  </span>
                </div>

                {item.photos.length > 0 ? (
                  <button
                    type="button"
                    aria-expanded={keepsakeExpanded}
                    onClick={() => toggleKeepsake(item.id)}
                    className={styles.keepsakeToggleBtn}
                  >
                    <span>
                      View Keepsakes ({item.photos.length}) {keepsakeExpanded ? '▴' : '▾'}
                    </span>
                  </button>
                ) : (
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>No keepsakes uploaded</span>
                )}
              </div>

              {/* Collapsible Keepsake Images & Showcase/Repost Controls */}
              {keepsakeExpanded && item.photos.length > 0 && (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
                    gap: 12,
                    marginTop: 14,
                    paddingTop: 14,
                    borderTop: '1px solid var(--border-light)',
                  }}
                >
                  {item.photos.map(photo => (
                    <div
                      key={photo.id}
                      style={{
                        borderRadius: 12,
                        border: photo.showcased ? '2px solid #1D9E75' : '1px solid var(--border)',
                        overflow: 'hidden',
                        background: '#fafaf8',
                      }}
                    >
                      <Image
                        src={photo.cloudinaryUrl}
                        alt={photo.tagline || 'Customer keepsake card'}
                        width={360}
                        height={450}
                        style={{ width: '100%', height: 'auto', display: 'block' }}
                      />
                      <div style={{ padding: '10px', display: 'flex', flexDirection: 'column', gap: 6 }}>
                        {item.consentFeaturePhotos ? (
                          <>
                            <button
                              type="button"
                              disabled={busyId === photo.id}
                              onClick={() =>
                                void patchFeedback(item.id, {
                                  photoId: photo.id,
                                  showcased: !photo.showcased,
                                })
                              }
                              style={{
                                width: '100%',
                                padding: '7px 10px',
                                borderRadius: 9,
                                border: 'none',
                                cursor: 'pointer',
                                fontSize: 12,
                                fontWeight: 700,
                                background: photo.showcased ? '#1D9E75' : '#e8f5f0',
                                color: photo.showcased ? '#ffffff' : '#0d6b50',
                              }}
                            >
                              {photo.showcased ? 'Showcased on StayLocal ✓' : 'Showcase on StayLocal'}
                            </button>
                            <a
                              href={cloudinaryDownloadUrl(photo.cloudinaryUrl)}
                              download={`staylocal-repost-${photo.id}.jpg`}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{
                                display: 'block',
                                width: '100%',
                                padding: '6px 10px',
                                borderRadius: 9,
                                border: '1px solid #d1d5db',
                                background: '#ffffff',
                                color: '#1a1a1a',
                                fontSize: 11.5,
                                fontWeight: 700,
                                textAlign: 'center',
                                textDecoration: 'none',
                              }}
                            >
                              Save for @stay_local_now ↗
                            </a>
                            <button
                              type="button"
                              onClick={() =>
                                void copyRepostCaption(photo.id, item.customerFirstName, item.tripTitle)
                              }
                              style={{
                                width: '100%',
                                padding: '5px 10px',
                                borderRadius: 9,
                                border: '1px solid #e5e7eb',
                                background: '#f9fafb',
                                color: '#374151',
                                fontSize: 11,
                                fontWeight: 600,
                                cursor: 'pointer',
                              }}
                            >
                              {copiedPhotoId === photo.id ? 'Repost Caption Copied ✓' : 'Copy Repost Caption'}
                            </button>
                          </>
                        ) : (
                          <span style={{ display: 'block', fontSize: 11.5, color: '#6b7280', textAlign: 'center' }}>
                            No site showcase consent
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </article>
          )
        })}

        {filtered.length === 0 && (
          <div
            style={{
              background: '#ffffff',
              border: '1px solid var(--border)',
              borderRadius: 16,
              padding: '32px 24px',
              textAlign: 'center',
              color: 'var(--text-secondary)',
              fontSize: 14,
            }}
          >
            {items.length === 0
              ? 'No feedback submissions yet.'
              : 'No feedback entries match this category, filter, or search.'}
          </div>
        )}
      </div>
    </div>
  )
}
