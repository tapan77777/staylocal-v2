'use client'
import { useState } from 'react'

import { brand } from '@/lib/config'
import type { FeedbackTemplateKey, KeepsakePhotoItem } from '@/lib/feedback/demo-data'
import {
  buildKeepsakeCaption,
  copyKeepsakeCaption,
  downloadKeepsakeImage,
  shareKeepsakeOnDevice,
} from '@/lib/feedback/share-actions'
import f from './Feedback.module.css'

interface KeepsakeShareBarProps {
  photo: KeepsakePhotoItem
  template: FeedbackTemplateKey
  tripTitle: string
  location: string
  tagline: string
  productKind?: string
  overallRating?: number
  shareUrl?: string
  compact?: boolean
}

function WhatsAppSvg() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
    </svg>
  )
}

function InstagramSvg() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  )
}

function FacebookSvg() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
    </svg>
  )
}

function DownloadSvg() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  )
}

export default function KeepsakeShareBar({
  photo,
  template,
  tripTitle,
  location,
  tagline,
  productKind,
  overallRating,
  shareUrl,
  compact = false,
}: KeepsakeShareBarProps) {
  const [shareNote, setShareNote] = useState('')

  const rawCaption = buildKeepsakeCaption({
    tripTitle,
    location,
    tagline,
    overallRating,
    shareUrl,
  })
  const encodedCaption = encodeURIComponent(rawCaption)
  const encodedUrl = encodeURIComponent(shareUrl || brand.siteUrl)

  async function handleInstagram() {
    const copyPromise = copyKeepsakeCaption(rawCaption)
    const outcome = await shareKeepsakeOnDevice(photo, tripTitle, rawCaption, productKind)
    await copyPromise

    if (outcome === 'shared-file' || outcome === 'shared-link') {
      setShareNote('Copied @stay_local_now & caption — paste @stay_local_now to be featured on our page!')
      return
    }
    if (outcome === 'cancelled') {
      setShareNote('Copied @stay_local_now & caption — paste @stay_local_now when you share on Instagram!')
      return
    }

    downloadKeepsakeImage(photo, template)
    setShareNote(
      'Downloaded JPEG & copied @stay_local_now caption — paste @stay_local_now on Instagram to be featured on our page!',
    )
  }

  async function handleWhatsApp() {
    const outcome = await shareKeepsakeOnDevice(photo, tripTitle, rawCaption, productKind)
    if (outcome === 'shared-file' || outcome === 'shared-link') {
      setShareNote('Opened mobile share sheet with your keepsake image ready for WhatsApp Status or chats!')
      return
    }
    if (outcome === 'cancelled') {
      return
    }

    downloadKeepsakeImage(photo, template)
    if (typeof window !== 'undefined') {
      window.open(`https://wa.me/?text=${encodedCaption}`, '_blank', 'noopener,noreferrer')
    }
    setShareNote(
      'Downloaded your keepsake JPEG and opened WhatsApp — attach the downloaded image to post it on WhatsApp Status!',
    )
  }

  return (
    <div className={f.shareBarWrap}>
      <button
        type="button"
        className={compact ? f.secondaryBtn : f.primaryBtn}
        onClick={() => downloadKeepsakeImage(photo, template)}
      >
        <DownloadSvg />
        <span>{compact ? 'Download Keepsake (JPEG)' : 'Download JPEG'}</span>
      </button>

      <div className={f.socialShareStrip} role="group" aria-label="Share keepsake on social platforms">
        <button
          type="button"
          className={`${f.socialActionBtn} ${f.socialIg}`}
          onClick={() => void handleInstagram()}
          aria-label="Share on Instagram (Download and Copy)"
        >
          <InstagramSvg />
          <span>Share on Instagram</span>
          <span className={f.defaultBadge}>Default</span>
        </button>

        <a
          href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
          target="_blank"
          rel="noopener noreferrer"
          className={`${f.socialActionBtn} ${f.socialFb}`}
          aria-label="Share on Facebook"
        >
          <FacebookSvg />
          <span>Share on Facebook</span>
        </a>

        <button
          type="button"
          className={`${f.socialActionBtn} ${f.socialWa}`}
          onClick={() => void handleWhatsApp()}
          aria-label="Share on WhatsApp"
        >
          <WhatsAppSvg />
          <span>Share on WhatsApp</span>
        </button>
      </div>

      {shareNote && (
        <p role="status" className={f.shareHint}>
          {shareNote}
        </p>
      )}
    </div>
  )
}
