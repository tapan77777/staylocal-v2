'use client'
import { useState } from 'react'
import Link from 'next/link'

import {
  DEMO_INVITES,
  TEMPORARY_TAGLINES,
  type DemoInviteState,
  type DemoProductKind,
  type FeedbackInviteContext,
  type FeedbackTemplateKey,
  type KeepsakePhotoItem,
} from '@/lib/feedback/demo-data'
import { waLink } from '@/lib/config'
import { downloadKeepsakeImage } from '@/lib/feedback/share-actions'
import { dataUrlToJpegFile } from '@/lib/feedback/template-canvas'
import KeepsakeShareBar from './KeepsakeShareBar'
import KeepsakeStudio from './KeepsakeStudio'
import f from './Feedback.module.css'

const RATING_LABELS: Record<number, string> = {
  0: 'Tap a star to rate',
  1: 'Needs work',
  2: 'Below expectations',
  3: 'Good experience',
  4: 'Great journey!',
  5: 'Unforgettable!',
}

const RECOMMEND_OPTIONS = ['Yes, definitely', 'Maybe', 'Not really'] as const

type FlowStep = 'form' | 'keepsake' | 'done'

function StarIcon({ filled }: { filled: boolean }) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill={filled ? '#F59E0B' : 'none'}
      stroke={filled ? '#D97706' : '#B5B0A4'}
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  )
}

function AspectStars({
  label,
  value,
  onChange,
}: {
  label: string
  value: number
  onChange: (n: number) => void
}) {
  return (
    <div className={f.aspectRow}>
      <span>{label}</span>
      <div className={f.starRow} role="radiogroup" aria-label={label}>
        {[1, 2, 3, 4, 5].map(n => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${label}: ${n} out of 5`}
            className={f.starBtn}
            onClick={() => onChange(n)}
          >
            <StarIcon filled={n <= value} />
          </button>
        ))}
      </div>
    </div>
  )
}

interface FeedbackExperienceProps {
  mode?: 'demo' | 'live'
  liveToken?: string
  initialState?: DemoInviteState | 'invalid'
  liveContext?: FeedbackInviteContext
  existingShareId?: string | null
}

export default function FeedbackExperience({
  mode = 'demo',
  liveToken = '',
  initialState = 'valid',
  liveContext,
  existingShareId = null,
}: FeedbackExperienceProps) {
  const isLive = mode === 'live'
  const [demoKind, setDemoKind] = useState<DemoProductKind>('ADVENTURE')
  const [inviteState, setInviteState] = useState<DemoInviteState | 'invalid'>(
    isLive ? initialState : 'valid',
  )

  // Step 1: 5 Feedback questions (all ratings default 0)
  const [overallRating, setOverallRating] = useState<number>(0)
  const [guideRating, setGuideRating] = useState<number>(0)
  const [safetyRating, setSafetyRating] = useState<number>(0)
  const [pacingRating, setPacingRating] = useState<number>(0)
  const [supportRating, setSupportRating] = useState<number>(0)
  const [comment, setComment] = useState<string>('')
  const [recommend, setRecommend] = useState<string>('Yes, definitely')
  const [consentPublishReview, setConsentPublishReview] = useState(false)

  // Step 2: Optional Travel Keepsake Studio
  const [photos, setPhotos] = useState<KeepsakePhotoItem[]>([])
  const [template, setTemplate] = useState<FeedbackTemplateKey>('emerald-stamp')
  const [tagline, setTagline] = useState<string>(TEMPORARY_TAGLINES[0])
  const [consentFeaturePhotos, setConsentFeaturePhotos] = useState(false)

  const [step, setStep] = useState<FlowStep>('form')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [savingKeepsakes, setSavingKeepsakes] = useState(false)
  const [keepsakeError, setKeepsakeError] = useState('')
  const [liveShareUrl, setLiveShareUrl] = useState<string | undefined>(undefined)

  const context = isLive && liveContext ? liveContext : DEMO_INVITES[demoKind]

  function resetDemo() {
    if (isLive) return
    setOverallRating(0)
    setGuideRating(0)
    setSafetyRating(0)
    setPacingRating(0)
    setSupportRating(0)
    setComment('')
    setRecommend('Yes, definitely')
    setConsentPublishReview(false)
    setConsentFeaturePhotos(false)
    setPhotos([])
    setTemplate('emerald-stamp')
    setTagline(TEMPORARY_TAGLINES[0])
    setStep('form')
    setError('')
    setKeepsakeError('')
  }

  async function handleSubmitFeedback(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (
      overallRating < 1 ||
      guideRating < 1 ||
      safetyRating < 1 ||
      pacingRating < 1 ||
      supportRating < 1
    ) {
      setError('Please select a 1–5 star rating for questions 1, 2, and 3.')
      return
    }
    if (comment.trim().length > 2000) {
      setError('Please keep your review under 2,000 characters.')
      return
    }
    setError('')

    if (!isLive) {
      setStep('keepsake')
      return
    }

    setSubmitting(true)
    try {
      const submitRes = await fetch('/api/feedback/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: liveToken,
          overallRating,
          guideRating,
          safetyRating,
          pacingRating,
          communication: `${supportRating}/5`,
          highlight: '',
          comment: comment.trim(),
          recommend,
          consentPublishReview,
          consentFeaturePhotos: false,
          photos: [],
        }),
      })
      const submitJson = (await submitRes.json().catch(() => ({}))) as {
        success?: boolean
        shareUrl?: string
        error?: string
      }
      if (!submitRes.ok || !submitJson.success) {
        throw new Error(submitJson.error || 'Could not save your feedback. Please retry.')
      }

      setLiveShareUrl(submitJson.shareUrl)
      setStep('keepsake')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while saving your feedback.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleFinishKeepsakes() {
    setKeepsakeError('')
    if (!isLive || photos.length === 0) {
      setStep('done')
      return
    }

    setSavingKeepsakes(true)
    try {
      const uploadedPhotos: Array<{
        cloudinaryUrl: string
        cloudinaryPublicId: string
        templateKey: FeedbackTemplateKey
        tagline: string
      }> = []

      for (const item of photos) {
        const jpegFile = await dataUrlToJpegFile(
          item.renderedUrl || item.sourceUrl,
          `staylocal-keepsake-${item.id}.jpg`,
        )
        const uploadRes = await fetch('/api/feedback/upload', {
          method: 'POST',
          headers: {
            'Content-Type': 'image/jpeg',
            'x-feedback-token': liveToken,
          },
          body: jpegFile,
        })
        const uploadJson = (await uploadRes.json().catch(() => ({}))) as {
          url?: string
          publicId?: string
          error?: string
        }
        if (!uploadRes.ok || !uploadJson.url || !uploadJson.publicId) {
          throw new Error(uploadJson.error || 'Could not upload your keepsake photo. Please retry.')
        }
        uploadedPhotos.push({
          cloudinaryUrl: uploadJson.url,
          cloudinaryPublicId: uploadJson.publicId,
          templateKey: template,
          tagline,
        })
      }

      const saveRes = await fetch('/api/feedback/keepsakes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: liveToken,
          consentFeaturePhotos,
          photos: uploadedPhotos,
        }),
      })
      const saveJson = (await saveRes.json().catch(() => ({}))) as {
        success?: boolean
        shareUrl?: string
        error?: string
      }
      if (!saveRes.ok || !saveJson.success) {
        throw new Error(saveJson.error || 'Could not save your keepsake cards. Please retry.')
      }

      setLiveShareUrl(saveJson.shareUrl)
      setStep('done')
    } catch (err) {
      setKeepsakeError(err instanceof Error ? err.message : 'Could not save keepsake cards.')
    } finally {
      setSavingKeepsakes(false)
    }
  }

  function handleSkipKeepsakes() {
    setPhotos([])
    setConsentFeaturePhotos(false)
    setKeepsakeError('')
    setStep('done')
  }

  const demoSwitcher = !isLive ? (
    <div className={f.demoBar}>
      <div>
        <strong>UI / UX Demo Mode</strong> · Previewing feedback experience &amp; keepsake templates.
      </div>
      <div className={f.demoControls}>
        {(['ADVENTURE', 'TREK', 'TOUR'] as const).map(kind => (
          <button
            key={kind}
            type="button"
            className={`${f.demoPill} ${demoKind === kind ? f.demoPillActive : ''}`}
            onClick={() => {
              setDemoKind(kind)
              resetDemo()
            }}
          >
            {kind === 'ADVENTURE' ? 'Adventure' : kind === 'TREK' ? 'Trek' : 'Tour'}
          </button>
        ))}
        <span aria-hidden>|</span>
        {(['valid', 'used', 'expired'] as const).map(state => (
          <button
            key={state}
            type="button"
            className={`${f.demoPill} ${inviteState === state ? f.demoPillActive : ''}`}
            onClick={() => {
              setInviteState(state)
              resetDemo()
            }}
          >
            {state === 'valid' ? 'Valid link' : state === 'used' ? 'Already submitted' : 'Expired link'}
          </button>
        ))}
      </div>
    </div>
  ) : null

  if (inviteState === 'invalid') {
    return (
      <div className={f.page}>
        <div className={f.container}>
          <section className={f.stateCard} role="alert">
            <span className={f.contextBadge}>Feedback link unavailable</span>
            <h1>We could not verify this feedback link.</h1>
            <p className={f.studioSub} style={{ marginTop: 8 }}>
              Please open the exact personal link sent in your StayLocal email or WhatsApp message, or contact our team on WhatsApp if you need help.
            </p>
            <div className={f.shareBtnRow} style={{ marginTop: 18 }}>
              <a
                href={waLink('Hi StayLocal! Could you share my post-trip feedback link?')}
                target="_blank"
                rel="noopener noreferrer"
                className={f.primaryBtn}
                style={{ width: 'auto', textDecoration: 'none' }}
              >
                Ask for link on WhatsApp ↗
              </a>
              <Link href="/" className={f.secondaryBtn} style={{ width: 'auto' }}>
                Return Home
              </Link>
            </div>
          </section>
        </div>
      </div>
    )
  }

  if (inviteState === 'used') {
    return (
      <div className={f.page}>
        <div className={f.container}>
          {demoSwitcher}
          <section className={f.stateCard} role="status">
            <span className={f.contextBadge}>Feedback already received</span>
            <h1>Thank you again, {context.customerFirstName}!</h1>
            <p className={f.studioSub} style={{ marginTop: 8 }}>
              Your feedback for <strong>{context.tripTitle}</strong> has already been submitted using this single-use link.
            </p>
            <div className={f.shareBtnRow} style={{ marginTop: 18 }}>
              {existingShareId && (
                <Link href={`/share/${existingShareId}`} className={f.primaryBtn} style={{ width: 'auto', textDecoration: 'none' }}>
                  View Your Keepsake Card →
                </Link>
              )}
              <Link href="/adventures" className={f.secondaryBtn} style={{ width: 'auto' }}>
                Explore Adventures
              </Link>
              <Link href="/treks" className={f.secondaryBtn} style={{ width: 'auto' }}>
                Explore Treks
              </Link>
            </div>
          </section>
        </div>
      </div>
    )
  }

  if (inviteState === 'expired') {
    return (
      <div className={f.page}>
        <div className={f.container}>
          {demoSwitcher}
          <section className={f.stateCard} role="alert">
            <span className={f.contextBadge}>Link unavailable</span>
            <h1>This feedback link has expired.</h1>
            <p className={f.studioSub} style={{ marginTop: 8 }}>
              Invite links stay active for 30 days after trip completion. Need a fresh link for your booking? Message our team on WhatsApp.
            </p>
            <div className={f.shareBtnRow} style={{ marginTop: 18 }}>
              <a
                href={waLink('Hi StayLocal! My feedback link expired — could you resend a new one for my booking?')}
                target="_blank"
                rel="noopener noreferrer"
                className={f.primaryBtn}
                style={{ width: 'auto', textDecoration: 'none' }}
              >
                Request fresh link on WhatsApp ↗
              </a>
              <Link href="/" className={f.secondaryBtn} style={{ width: 'auto' }}>
                Return Home
              </Link>
            </div>
          </section>
        </div>
      </div>
    )
  }

  if (step === 'done') {
    return (
      <div className={f.page}>
        <div className={f.container}>
          {demoSwitcher}
          <section className={f.stateCard} role="status">
            <span className={f.contextBadge}>
              {isLive ? 'Feedback received' : 'Feedback recorded (Demo)'}
            </span>
            <h1>Thank you, {context.customerFirstName}!</h1>
            <p className={f.studioSub}>
              We recorded your <strong>{overallRating}/5 ★</strong> review for <strong>{context.tripTitle}</strong> ({context.location}).
            </p>

            {photos.length > 0 ? (
              <div className={f.shareHub}>
                <div className={f.shareCardGrid}>
                  {photos.map((item, idx) => (
                    <div key={item.id}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- client canvas data URL preview */}
                      <img
                        src={item.renderedUrl || item.sourceUrl}
                        alt={`StayLocal travel keepsake ${idx + 1}`}
                        className={f.sharePreviewImg}
                      />
                      {photos.length > 1 && (
                        <button
                          type="button"
                          className={f.secondaryBtn}
                          style={{ marginTop: 8 }}
                          onClick={() => downloadKeepsakeImage(item, template)}
                        >
                          Download Card {idx + 1} (JPEG)
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                <div>
                  <h2 style={{ fontFamily: 'var(--font-playfair)', fontSize: 21, margin: '0 0 8px' }}>
                    Share your travel keepsake
                  </h2>
                  <p className={f.studioSub}>
                    Download your branded StayLocal card or share directly with @stay_local_now.
                  </p>

                  <KeepsakeShareBar
                    photo={photos[0]}
                    template={template}
                    tripTitle={context.tripTitle}
                    location={context.location}
                    tagline={tagline}
                    productKind={context.productKind}
                    overallRating={overallRating}
                    shareUrl={liveShareUrl}
                  />

                  <p className={f.shareHint}>
                    Note: Instagram and WhatsApp attach your branded @stay_local_now keepsake image directly on supported mobile browsers; on desktop we download the JPEG ready for posting.
                  </p>
                </div>
              </div>
            ) : (
              <p className={f.studioSub} style={{ marginTop: 12 }}>
                {isLive
                  ? 'No keepsake photos were attached (optional). Thank you again for helping future StayLocal travellers!'
                  : 'No keepsake photos were attached (optional). You can edit your demo response below anytime.'}
              </p>
            )}

            <div className={f.shareBtnRow} style={{ marginTop: 22 }}>
              {!isLive && (
                <button type="button" className={f.secondaryBtn} style={{ width: 'auto' }} onClick={resetDemo}>
                  ← Edit Demo Response
                </button>
              )}
              {liveShareUrl && photos.length > 0 && (
                <a href={liveShareUrl} className={f.secondaryBtn} style={{ width: 'auto' }}>
                  Open Public Share Page ↗
                </a>
              )}
              <Link href="/" className={f.secondaryBtn} style={{ width: 'auto' }}>
                Back to StayLocal
              </Link>
            </div>
          </section>
        </div>
      </div>
    )
  }

  return (
    <div className={f.page}>
      <div className={f.container}>
        {demoSwitcher}

        <header className={f.header}>
          <span className={f.contextBadge}>
            {context.productLabel} · {context.location}
          </span>
          <h1>
            {step === 'form'
              ? `Hi ${context.customerFirstName}, how was your ${context.tripTitle}?`
              : `Create your ${context.tripTitle} keepsake`}
          </h1>
          <p>
            {step === 'form'
              ? `${context.completedDateLabel} · Step 1 of 2 — takes under 2 minutes.`
              : 'Optional Step 2 of 2 · Turn your favourite photos into a branded StayLocal card or skip anytime.'}
          </p>
        </header>

        <div className={f.singleStepWrap}>
          {step === 'form' ? (
            <form className={f.formCard} onSubmit={handleSubmitFeedback} noValidate>
              {/* Question 1 */}
              <div className={f.questionBlock}>
                <span className={f.qLabel}>1. Overall, how would you rate your experience?</span>
                <div className={f.starRow} role="radiogroup" aria-label="Overall rating">
                  {[1, 2, 3, 4, 5].map(n => (
                    <button
                      key={n}
                      type="button"
                      role="radio"
                      aria-checked={overallRating === n}
                      aria-label={`Overall rating: ${n} out of 5`}
                      className={f.starBtn}
                      onClick={() => setOverallRating(n)}
                    >
                      <StarIcon filled={n <= overallRating} />
                    </button>
                  ))}
                  <span className={f.ratingText}>{RATING_LABELS[overallRating]}</span>
                </div>
              </div>

              {/* Question 2 */}
              <div className={f.questionBlock}>
                <span className={f.qLabel}>2. How did each part of the trip feel?</span>
                <div className={f.aspectGrid}>
                  <AspectStars label="Guide, crew & host support" value={guideRating} onChange={setGuideRating} />
                  <AspectStars label="Safety, equipment & stays" value={safetyRating} onChange={setSafetyRating} />
                  <AspectStars label="Itinerary pacing & value" value={pacingRating} onChange={setPacingRating} />
                </div>
              </div>

              {/* Question 3 */}
              <div className={f.questionBlock}>
                <span className={f.qLabel}>3. How clear was pre-trip booking &amp; WhatsApp support?</span>
                <div className={f.aspectGrid}>
                  <AspectStars
                    label="Pre-trip booking & WhatsApp support"
                    value={supportRating}
                    onChange={setSupportRating}
                  />
                </div>
              </div>

              {/* Question 4 */}
              <div className={f.questionBlock}>
                <label htmlFor="review-textarea" className={f.qLabel}>
                  4. Share your review — what stood out and what can we improve?
                </label>
                <span className={f.qHint}>Optional · Up to 2,000 characters ({comment.length}/2000)</span>
                <textarea
                  id="review-textarea"
                  rows={4}
                  maxLength={2000}
                  className={f.textarea}
                  value={comment}
                  onChange={e => setComment(e.target.value)}
                  placeholder="Optional — tell us about your guide, comfort, arrangements, or anything we should improve…"
                />
              </div>

              {/* Question 5 */}
              <div className={f.questionBlock}>
                <span className={f.qLabel}>5. Would you recommend StayLocal to friends or family?</span>
                <div className={f.pillGroup} role="radiogroup" aria-label="Recommend StayLocal">
                  {RECOMMEND_OPTIONS.map(opt => (
                    <button
                      key={opt}
                      type="button"
                      role="radio"
                      aria-checked={recommend === opt}
                      className={`${f.choicePill} ${recommend === opt ? f.choicePillActive : ''}`}
                      onClick={() => setRecommend(opt)}
                    >
                      {opt}
                    </button>
                  ))}
                </div>

                <div className={f.consentList}>
                  <label className={f.consentLabel}>
                    <input
                      type="checkbox"
                      checked={consentPublishReview}
                      onChange={e => setConsentPublishReview(e.target.checked)}
                    />
                    <span>Yes, StayLocal may display my first name and review on the website.</span>
                  </label>
                </div>
              </div>

              {error && (
                <p role="alert" className={f.errorAlert}>
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className={f.primaryBtn}
                style={{ marginTop: 12 }}
              >
                {submitting ? 'Saving feedback…' : 'Submit Feedback →'}
              </button>
            </form>
          ) : (
            <section aria-label="Optional keepsake step">
              <div className={f.stepBar}>
                <span className={f.stepBadge}>✓ Feedback Saved · Optional Keepsake Studio</span>
                <button
                  type="button"
                  className={f.skipBtn}
                  onClick={handleSkipKeepsakes}
                  disabled={savingKeepsakes}
                >
                  Skip Keepsake →
                </button>
              </div>

              <KeepsakeStudio
                context={context}
                photos={photos}
                onPhotosChange={setPhotos}
                template={template}
                onTemplateChange={setTemplate}
                tagline={tagline}
                onTaglineChange={setTagline}
                consentFeaturePhotos={consentFeaturePhotos}
                onConsentFeaturePhotosChange={setConsentFeaturePhotos}
                demoMode={!isLive}
                shareUrl={liveShareUrl}
              />

              {keepsakeError && (
                <p role="alert" className={f.errorAlert}>
                  {keepsakeError}
                </p>
              )}

              <div className={f.keepsakeFooter}>
                {photos.length > 0 && (
                  <button
                    type="button"
                    disabled={savingKeepsakes}
                    className={f.primaryBtn}
                    style={{ flex: 1 }}
                    onClick={() => void handleFinishKeepsakes()}
                  >
                    {savingKeepsakes ? 'Saving keepsakes…' : 'Save Keepsakes & Finish →'}
                  </button>
                )}
                <button
                  type="button"
                  disabled={savingKeepsakes}
                  className={f.secondaryBtn}
                  style={{ flex: photos.length > 0 ? undefined : 1, width: photos.length > 0 ? 'auto' : '100%' }}
                  onClick={handleSkipKeepsakes}
                >
                  Skip &amp; Finish →
                </button>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}
