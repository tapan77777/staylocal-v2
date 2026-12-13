'use client'
import { useState } from 'react'

import TrekPhoto from '@/components/treks/TrekPhoto'
import a from './Activities.module.css'

interface GalleryPhoto {
  src: string
  alt: string
  caption: string
}

interface ActivityGalleryProps {
  photos: GalleryPhoto[]
  fallbackTitle: string
}

export default function ActivityGallery({ photos, fallbackTitle }: ActivityGalleryProps) {
  const safePhotos = photos.filter(p => Boolean(p.src))
  const [index, setIndex] = useState(0)

  if (safePhotos.length === 0) return null

  const active = safePhotos[index] ?? safePhotos[0]
  const canSwitch = safePhotos.length > 1

  const step = (delta: number) => {
    setIndex(prev => (prev + delta + safePhotos.length) % safePhotos.length)
  }

  return (
    <div className={a.galleryWrap}>
      <div className={a.galleryStage}>
        <TrekPhoto
          photo={{ src: active.src, alt: active.alt || fallbackTitle, caption: active.caption }}
          eager
          sizes="(max-width: 900px) 100vw, 55vw"
        />
        {canSwitch && (
          <>
            <button
              type="button"
              className={`${a.galleryArrow} ${a.galleryArrowLeft}`}
              onClick={() => step(-1)}
              aria-label="Previous photo"
            >
              ‹
            </button>
            <button
              type="button"
              className={`${a.galleryArrow} ${a.galleryArrowRight}`}
              onClick={() => step(1)}
              aria-label="Next photo"
            >
              ›
            </button>
          </>
        )}
      </div>

      {canSwitch && (
        <div className={a.thumbRow} role="tablist" aria-label="Activity photos">
          {safePhotos.map((photo, i) => (
            <button
              key={`${photo.src}-${i}`}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={`View photo ${i + 1}: ${photo.caption || photo.alt || fallbackTitle}`}
              className={`${a.thumbBtn} ${i === index ? a.thumbBtnActive : ''}`}
              onClick={() => setIndex(i)}
            >
              <TrekPhoto photo={photo} sizes="110px" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
