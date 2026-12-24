'use client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

interface Props {
  id: number
  current: string
  customerEmail?: string
  customerPhone?: string
  feedbackEnabled?: boolean
  emailConfigured?: boolean
  inviteSummary?: {
    emailStatus: string
    usedAt: string | null
    shareId: string | null
  } | null
}

export default function BookingActions({
  id,
  current,
  customerEmail = '',
  customerPhone = '',
  feedbackEnabled = false,
  emailConfigured = false,
  inviteSummary = null,
}: Props) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [promptEmail, setPromptEmail] = useState(false)
  const [emailInput, setEmailInput] = useState(customerEmail)
  const [generatedLink, setGeneratedLink] = useState<string | null>(null)
  const [generatedWhatsappUrl, setGeneratedWhatsappUrl] = useState<string | null>(null)
  const [generatedWhatsappMessage, setGeneratedWhatsappMessage] = useState<string | null>(null)
  const [dispatchInfo, setDispatchInfo] = useState<string | null>(null)
  const [copiedMode, setCopiedMode] = useState<'link' | 'msg' | null>(null)

  const update = async (status: string) => {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch(`/api/admin/bookings/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      })
      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        setError(data.error || 'Could not update booking. Please retry.')
        return
      }
      router.refresh()
    } catch {
      setError('Network error. Booking status was not changed.')
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteBooking = async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch(`/api/admin/bookings/${id}`, { method: 'DELETE' })
      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        setError(data.error || 'Could not delete booking. Please retry.')
        return
      }
      setConfirmDelete(false)
      router.refresh()
    } catch {
      setError('Network error while deleting booking.')
    } finally {
      setLoading(false)
    }
  }

  const completeAndIssueInvite = async (
    mode: 'auto' | 'whatsapp',
    overrideEmail?: string,
  ) => {
    if (mode === 'auto') {
      const targetEmail = (overrideEmail ?? emailInput ?? customerEmail).trim()
      if (!targetEmail) {
        setPromptEmail(true)
        return
      }
    }

    setLoading(true)
    setError(null)
    setDispatchInfo(null)
    setCopiedMode(null)

    try {
      const response = await fetch(`/api/admin/bookings/${id}/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deliveryMode: mode,
          ...(overrideEmail !== undefined ? { email: overrideEmail.trim() } : {}),
          resend: current === 'completed',
        }),
      })
      const data = (await response.json().catch(() => ({}))) as {
        error?: string
        feedbackUrl?: string
        whatsappUrl?: string
        whatsappMessage?: string
        emailSent?: boolean
        emailStatus?: string
        emailReason?: string
      }
      if (!response.ok) {
        setError(data.error || 'Could not complete booking and generate feedback link.')
        return
      }

      setPromptEmail(false)
      setGeneratedLink(data.feedbackUrl ?? null)
      setGeneratedWhatsappUrl(data.whatsappUrl ?? null)
      setGeneratedWhatsappMessage(data.whatsappMessage ?? null)

      if (data.emailSent) {
        setDispatchInfo('Feedback email sent via Cloudflare (WhatsApp link also ready below).')
      } else if (data.emailStatus === 'whatsapp_manual') {
        setDispatchInfo(
          customerPhone
            ? `WhatsApp feedback link ready for ${customerPhone}.`
            : 'Feedback link ready — send or copy below.',
        )
      } else {
        setDispatchInfo(
          data.emailReason || 'Feedback link ready — use Send on WhatsApp or Copy below.',
        )
      }
      router.refresh()
    } catch {
      setError('Network error while generating feedback invite.')
    } finally {
      setLoading(false)
    }
  }

  async function copyText(kind: 'link' | 'msg', text: string | null) {
    if (!text) return
    try {
      await navigator.clipboard.writeText(text)
      setCopiedMode(kind)
    } catch {
      setCopiedMode(null)
    }
  }

  const showFeedbackActions =
    feedbackEnabled &&
    current !== 'cancelled' &&
    !inviteSummary?.usedAt

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 7, minWidth: 230 }}>
      {/* Row 1: Core booking status & Delete */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
          {current !== 'confirmed' && current !== 'completed' && (
            <button onClick={() => void update('confirmed')} disabled={loading} style={btn('#065f46', '#d1fae5')}>
              Confirm
            </button>
          )}
          {current !== 'cancelled' && current !== 'completed' && (
            <button onClick={() => void update('cancelled')} disabled={loading} style={btn('#92400e', '#fef3c7')}>
              Cancel
            </button>
          )}
        </div>

        {!confirmDelete ? (
          <button
            type="button"
            disabled={loading}
            onClick={() => setConfirmDelete(true)}
            style={btn('#991b1b', '#fee2e2')}
          >
            Delete
          </button>
        ) : (
          <div style={{ display: 'inline-flex', gap: 5, alignItems: 'center' }}>
            <button
              type="button"
              disabled={loading}
              onClick={() => void handleDeleteBooking()}
              style={btn('#ffffff', '#dc2626')}
            >
              Confirm Delete
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => setConfirmDelete(false)}
              style={btn('#374151', '#f3f4f6')}
            >
              Keep
            </button>
          </div>
        )}
      </div>

      {/* Row 2: Feedback completion & WhatsApp dispatch */}
      {showFeedbackActions && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {emailConfigured && (
            <button
              onClick={() => void completeAndIssueInvite('auto')}
              disabled={loading}
              style={btn('#0d6b50', '#e8f5f0')}
            >
              {current === 'completed' ? 'Resend Email & Link' : 'Complete & Email'}
            </button>
          )}
          <button
            onClick={() => void completeAndIssueInvite('whatsapp')}
            disabled={loading}
            style={btn('#ffffff', '#1D9E75')}
          >
            {current === 'completed' ? 'New WhatsApp Link' : 'Complete & WhatsApp'}
          </button>
        </div>
      )}

      {inviteSummary?.usedAt && (
        <div style={{ fontSize: 11, color: '#065f46', fontWeight: 600 }}>
          Feedback submitted{inviteSummary.shareId ? (
            <>
              {' · '}
              <a href={`/share/${inviteSummary.shareId}`} target="_blank" rel="noopener noreferrer" style={{ color: '#0d6b50' }}>
                Share Card ↗
              </a>
            </>
          ) : null}
        </div>
      )}

      {!inviteSummary?.usedAt && inviteSummary && !generatedLink && (
        <div style={{ fontSize: 11, color: '#6b7280' }}>
          {inviteSummary.emailStatus === 'sent'
            ? 'Email sent · awaiting review'
            : inviteSummary.emailStatus === 'whatsapp_manual'
              ? 'WhatsApp link issued · awaiting review'
              : 'Link generated · awaiting review'}
        </div>
      )}

      {promptEmail && (
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <input
            type="email"
            placeholder="Customer email..."
            value={emailInput}
            onChange={e => setEmailInput(e.target.value)}
            style={{
              fontSize: 12,
              padding: '4px 8px',
              borderRadius: 8,
              border: '1px solid #d1d5db',
              width: 170,
            }}
          />
          <button
            type="button"
            disabled={loading}
            onClick={() => void completeAndIssueInvite('auto', emailInput)}
            style={btn('#ffffff', '#1D9E75')}
          >
            Send
          </button>
        </div>
      )}

      {dispatchInfo && (
        <p style={{ fontSize: 11, color: '#0d6b50', margin: 0, maxWidth: 280, whiteSpace: 'normal' }}>
          {dispatchInfo}
        </p>
      )}

      {generatedLink && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
          {generatedWhatsappUrl && (
            <a
              href={generatedWhatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{ ...btn('#ffffff', '#16a34a'), textDecoration: 'none' }}
            >
              Send on WhatsApp{customerPhone ? ` (${customerPhone})` : ''} ↗
            </a>
          )}
          <button
            type="button"
            onClick={() => void copyText('link', generatedLink)}
            style={btn('#1f2937', '#f3f4f6')}
          >
            {copiedMode === 'link' ? 'Copied Link ✓' : 'Copy Link'}
          </button>
          {generatedWhatsappMessage && (
            <button
              type="button"
              onClick={() => void copyText('msg', generatedWhatsappMessage)}
              style={btn('#1f2937', '#f3f4f6')}
            >
              {copiedMode === 'msg' ? 'Copied Message ✓' : 'Copy Message'}
            </button>
          )}
        </div>
      )}

      {error && (
        <p role="alert" style={{ color: '#b91c1c', fontSize: 12, margin: 0 }}>
          {error}
        </p>
      )}
    </div>
  )
}

const btn = (color: string, bg: string): React.CSSProperties => ({
  fontSize: 11,
  padding: '5px 10px',
  borderRadius: 999,
  border: 'none',
  cursor: 'pointer',
  fontWeight: 600,
  background: bg,
  color,
  lineHeight: 1.2,
})
