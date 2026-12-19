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
  compact?: boolean
}

function WhatsAppSvg() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
    </svg>
  )
}

function InstagramSvg() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  )
}

function XSvg() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M18.244 2H21.5l-7.11 8.126L22.75 22h-6.54l-5.12-6.697L5.23 22H1.97l7.605-8.69L1.5 2h6.705l4.628 6.12L18.244 2zm-1.14 18h1.805L7.22 3.896H5.284L17.104 20z" />
    </svg>
  )
}

function FacebookSvg() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
    </svg>
  )
}

function LinkedInSvg() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M6.94 5a2 2 0 1 1-4-.002 2 2 0 0 1 4 .002zM7 8.48H3V21h4V8.48zm6.32 0H9.34V21h3.94v-6.57c0-3.66 4.77-4 4.77 0V21H22v-7.93c0-6.17-7.06-5.94-8.72-2.91l.04-1.68z" />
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

function ShareSvg() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
      <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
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
  compact = false,
}: KeepsakeShareBarProps) {
  const [shareNote, setShareNote] = useState('')

  const rawCaption = buildKeepsakeCaption({
    tripTitle,
    location,
    tagline,
    overallRating,
  })
  const encodedCaption = encodeURIComponent(rawCaption)
  const encodedUrl = encodeURIComponent(brand.siteUrl)

  async function handleCopy() {
    const note = await copyKeepsakeCaption(rawCaption)
    setShareNote(note)
  }

  async function handleDeviceShare() {
    const note = await shareKeepsakeOnDevice(photo, tripTitle, rawCaption, productKind)
    setShareNote(note)
  }

  async function handleInstagram() {
    downloadKeepsakeImage(photo, template)
    await copyKeepsakeCaption(rawCaption)
    setShareNote('Downloaded JPEG & copied caption — open Instagram to share your Story or Reel!')
  }

  return (
    <div className={f.shareBarWrap}>
      <div className={f.studioActionsRow}>
        <button
          type="button"
          className={compact ? f.secondaryBtn : f.primaryBtn}
          style={{ flex: 1 }}
          onClick={() => downloadKeepsakeImage(photo, template)}
        >
          <DownloadSvg />
          <span>{compact ? 'Download Keepsake (JPEG)' : 'Download JPEG'}</span>
        </button>

        <button
          type="button"
          className={compact ? f.primaryBtn : f.secondaryBtn}
          style={{ flex: compact ? undefined : 1 }}
          onClick={() => void handleDeviceShare()}
          aria-label="Share card on device"
        >
          <ShareSvg />
          <span>Share on Device</span>
        </button>
      </div>

      <button
        type="button"
        className={f.copyLinkBtn}
        onClick={() => void handleCopy()}
      >
        Copy Caption &amp; StayLocal Link
      </button>

      <div className={f.socialShareStrip} role="group" aria-label="Share keepsake on social platforms">
        <a
          href={`https://wa.me/?text=${encodedCaption}`}
          target="_blank"
          rel="noopener noreferrer"
          className={`${f.socialPill} ${f.socialWa}`}
          aria-label="Share on WhatsApp"
        >
          <WhatsAppSvg />
          <span>WhatsApp</span>
        </a>

        <button
          type="button"
          className={`${f.socialPill} ${f.socialIg}`}
          onClick={() => void handleInstagram()}
          aria-label="Share on Instagram (Download and Copy)"
        >
          <InstagramSvg />
          <span>Instagram</span>
        </button>

        <a
          href={`https://twitter.com/intent/tweet?text=${encodedCaption}`}
          target="_blank"
          rel="noopener noreferrer"
          className={`${f.socialPill} ${f.socialX}`}
          aria-label="Share on X (Twitter)"
        >
          <XSvg />
          <span>X</span>
        </a>

        <a
          href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
          target="_blank"
          rel="noopener noreferrer"
          className={`${f.socialPill} ${f.socialFb}`}
          aria-label="Share on Facebook"
        >
          <FacebookSvg />
          <span>Facebook</span>
        </a>

        <a
          href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
          target="_blank"
          rel="noopener noreferrer"
          className={`${f.socialPill} ${f.socialLi}`}
          aria-label="Share on LinkedIn"
        >
          <LinkedInSvg />
          <span>LinkedIn</span>
        </a>
      </div>

      {shareNote && (
        <p role="status" className={f.shareHint}>
          {shareNote}
        </p>
      )}
    </div>
  )
}
