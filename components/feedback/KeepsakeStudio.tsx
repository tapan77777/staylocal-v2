'use client'
import { useEffect, useId, useState } from 'react'

import {
  TEMPORARY_TAGLINES,
  TEMPORARY_TEMPLATES,
  type FeedbackInviteContext,
  type FeedbackTemplateKey,
  type KeepsakePhotoItem,
} from '@/lib/feedback/demo-data'
import {
  readFileAsResizedDataUrl,
  renderBrandedKeepsake,
} from '@/lib/feedback/template-canvas'
import KeepsakeShareBar from './KeepsakeShareBar'
import f from './Feedback.module.css'

const MAX_PHOTOS = 4

interface KeepsakeStudioProps {
  context: FeedbackInviteContext
  photos: KeepsakePhotoItem[]
  onPhotosChange: (photos: KeepsakePhotoItem[]) => void
  template: FeedbackTemplateKey
  onTemplateChange: (key: FeedbackTemplateKey) => void
  tagline: string
  onTaglineChange: (tagline: string) => void
  consentFeaturePhotos: boolean
  onConsentFeaturePhotosChange: (checked: boolean) => void
  demoMode?: boolean
  shareUrl?: string
}

export default function KeepsakeStudio({
  context,
  photos,
  onPhotosChange,
  template,
  onTemplateChange,
  tagline,
  onTaglineChange,
  consentFeaturePhotos,
  onConsentFeaturePhotosChange,
  demoMode = true,
  shareUrl,
}: KeepsakeStudioProps) {
  const galleryInputId = useId()
  const cameraInputId = useId()
  const [selectedId, setSelectedId] = useState<string>(photos[0]?.id ?? '')
  const [busy, setBusy] = useState(false)
  const [photoError, setPhotoError] = useState('')

  const activePhoto = photos.find(p => p.id === selectedId) ?? photos[0] ?? null

  useEffect(() => {
    if (!photos.length) return
    let cancelled = false

    async function refreshTemplates() {
      const updated = await Promise.all(
        photos.map(async item => {
          try {
            const renderedUrl = await renderBrandedKeepsake(item.sourceUrl, {
              template,
              tripTitle: context.tripTitle,
              location: context.location,
              tagline,
            })
            return { ...item, renderedUrl }
          } catch {
            return { ...item, renderedUrl: item.sourceUrl }
          }
        }),
      )
      if (!cancelled) {
        onPhotosChange(updated)
      }
    }

    void refreshTemplates()
    return () => {
      cancelled = true
    }
    // Re-render only when template, tagline, context, or photo count/ids change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [template, tagline, context.tripTitle, context.location, photos.map(p => p.id).join(',')])

  async function addFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return
    setPhotoError('')
    const remaining = MAX_PHOTOS - photos.length
    if (remaining <= 0) {
      setPhotoError(`You can attach up to ${MAX_PHOTOS} photos per journey.`)
      return
    }

    const picked = Array.from(fileList).slice(0, remaining)
    const invalid = picked.find(
      file => !['image/jpeg', 'image/png', 'image/webp'].includes(file.type),
    )
    if (invalid) {
      setPhotoError('Please choose JPEG, PNG, or WebP images.')
      return
    }

    setBusy(true)
    try {
      const additions: KeepsakePhotoItem[] = []
      for (const file of picked) {
        const sourceUrl = await readFileAsResizedDataUrl(file)
        const renderedUrl = await renderBrandedKeepsake(sourceUrl, {
          template,
          tripTitle: context.tripTitle,
          location: context.location,
          tagline,
        }).catch(() => sourceUrl)
        additions.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: file.name,
          sourceUrl,
          renderedUrl,
        })
      }
      const next = [...photos, ...additions]
      onPhotosChange(next)
      if (additions[0]) setSelectedId(additions[0].id)
    } catch {
      setPhotoError('One of the photos could not be processed. Please try another image.')
    } finally {
      setBusy(false)
    }
  }

  async function addSamplePhoto() {
    const sampleSrc = context.samplePhotoSrc
    if (!sampleSrc) return
    if (photos.length >= MAX_PHOTOS) {
      setPhotoError(`Maximum ${MAX_PHOTOS} photos reached.`)
      return
    }
    setPhotoError('')
    setBusy(true)
    try {
      const renderedUrl = await renderBrandedKeepsake(sampleSrc, {
        template,
        tripTitle: context.tripTitle,
        location: context.location,
        tagline,
      }).catch(() => sampleSrc)
      const sample: KeepsakePhotoItem = {
        id: `sample-${Date.now()}`,
        name: `${context.tripTitle.toLowerCase().replace(/\s+/g, '-')}.jpg`,
        sourceUrl: sampleSrc,
        renderedUrl,
      }
      onPhotosChange([...photos, sample])
      setSelectedId(sample.id)
    } finally {
      setBusy(false)
    }
  }

  function removePhoto(id: string) {
    const next = photos.filter(p => p.id !== id)
    onPhotosChange(next)
    if (selectedId === id) {
      setSelectedId(next[0]?.id ?? '')
    }
  }

  return (
    <aside className={f.studioCard} aria-labelledby="keepsake-studio-title">
      <div className={f.studioHead}>
        <h2 id="keepsake-studio-title">Travel Keepsake Studio</h2>
        <span className={f.optionalTag}>Optional</span>
      </div>
      <p className={f.studioSub}>
        Completely up to you — add up to {MAX_PHOTOS} trip photos from your gallery or camera to create a StayLocal keepsake card to download or share.
      </p>

      <div className={f.uploadActions}>
        <label htmlFor={galleryInputId} className={f.uploadBtn}>
          <span aria-hidden>🖼️</span> Choose Gallery
        </label>
        <input
          id={galleryInputId}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          hidden
          onChange={e => {
            void addFiles(e.target.files)
            e.target.value = ''
          }}
        />

        <label htmlFor={cameraInputId} className={f.uploadBtn}>
          <span aria-hidden>📷</span> Use Camera
        </label>
        <input
          id={cameraInputId}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          capture="environment"
          hidden
          onChange={e => {
            void addFiles(e.target.files)
            e.target.value = ''
          }}
        />
      </div>

      {demoMode && (
        <button
          type="button"
          className={f.sampleBtn}
          disabled={busy || photos.length >= MAX_PHOTOS}
          onClick={() => void addSamplePhoto()}
        >
          + Try with sample journey photo ({photos.length}/{MAX_PHOTOS})
        </button>
      )}

      {photoError && (
        <p role="alert" className={f.errorAlert}>
          {photoError}
        </p>
      )}

      {photos.length > 0 && (
        <div className={f.thumbStrip} aria-label="Uploaded photos">
          {photos.map((photo, idx) => (
            <div
              key={photo.id}
              className={`${f.thumbWrap} ${activePhoto?.id === photo.id ? f.thumbWrapActive : ''}`}
            >
              <button
                type="button"
                className={f.thumbSelect}
                aria-label={`Preview photo ${idx + 1}`}
                onClick={() => setSelectedId(photo.id)}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- client data URL thumbnail */}
                <img src={photo.sourceUrl} alt={`Selected travel upload ${idx + 1}`} />
              </button>
              <button
                type="button"
                className={f.thumbRemove}
                aria-label={`Remove photo ${idx + 1}`}
                onClick={() => removePhoto(photo.id)}
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}

      <div className={f.studioConsentBox}>
        <label className={f.consentLabel}>
          <input
            type="checkbox"
            checked={consentFeaturePhotos}
            onChange={e => onConsentFeaturePhotosChange(e.target.checked)}
          />
          <span>
            Yes, these uploaded photos can be featured on StayLocal pages (you retain photo ownership).
          </span>
        </label>
      </div>

      <div className={f.templateSection}>
        <small>Temporary theme template frame (3 styles)</small>
        <div className={f.pillGroup} role="radiogroup" aria-label="Keepsake template">
          {TEMPORARY_TEMPLATES.map(opt => (
            <button
              key={opt.key}
              type="button"
              role="radio"
              aria-checked={template === opt.key}
              className={`${f.choicePill} ${template === opt.key ? f.choicePillActive : ''}`}
              onClick={() => onTemplateChange(opt.key)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className={f.templateSection}>
        <small>Card tagline</small>
        <div className={f.pillGroup}>
          {TEMPORARY_TAGLINES.map(line => (
            <button
              key={line}
              type="button"
              className={`${f.choicePill} ${tagline === line ? f.choicePillActive : ''}`}
              onClick={() => onTaglineChange(line)}
            >
              {line}
            </button>
          ))}
        </div>
      </div>

      {activePhoto ? (
        <>
          <div className={f.previewFrame}>
            {/* eslint-disable-next-line @next/next/no-img-element -- client canvas data URL preview */}
            <img
              src={activePhoto.renderedUrl || activePhoto.sourceUrl}
              alt={`StayLocal keepsake preview using ${template} frame`}
            />
          </div>
          <KeepsakeShareBar
            photo={activePhoto}
            template={template}
            tripTitle={context.tripTitle}
            location={context.location}
            tagline={tagline}
            productKind={context.productKind}
            shareUrl={shareUrl}
            compact
          />
        </>
      ) : (
        <div className={f.studioPlaceholder}>
          {demoMode ? (
            <>
              No photos added yet — you can submit your feedback with or without photos, or tap{' '}
              <strong>Try with sample journey photo</strong> to preview the 3 StayLocal frames.
            </>
          ) : (
            <>
              No photos added yet — uploading keepsake cards is completely optional. Choose from Gallery or Camera above to create a StayLocal keepsake card.
            </>
          )}
        </div>
      )}
    </aside>
  )
}
