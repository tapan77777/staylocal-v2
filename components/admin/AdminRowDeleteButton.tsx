'use client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

interface AdminRowDeleteButtonProps {
  endpoint: string
  itemName: string
  onError?: (message: string) => void
  onDeleted?: () => void
}

export default function AdminRowDeleteButton({
  endpoint,
  itemName,
  onError,
  onDeleted,
}: AdminRowDeleteButtonProps) {
  const router = useRouter()
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)

  async function handleConfirm() {
    setBusy(true)
    onError?.('')
    try {
      const response = await fetch(endpoint, { method: 'DELETE' })
      const data = (await response.json().catch(() => ({}))) as { error?: string }
      if (!response.ok) {
        onError?.(data.error || `Could not delete ${itemName}.`)
        return
      }
      setConfirming(false)
      onDeleted?.()
      router.refresh()
    } catch {
      onError?.(`Network error while deleting ${itemName}.`)
    } finally {
      setBusy(false)
    }
  }

  if (!confirming) {
    return (
      <button
        type="button"
        disabled={busy}
        aria-label={`Delete ${itemName}`}
        onClick={() => setConfirming(true)}
        style={pill('#991b1b', '#fee2e2')}
      >
        Delete
      </button>
    )
  }

  return (
    <span style={{ display: 'inline-flex', gap: 5, alignItems: 'center' }}>
      <button
        type="button"
        disabled={busy}
        onClick={() => void handleConfirm()}
        style={pill('#ffffff', '#dc2626')}
      >
        {busy ? 'Deleting…' : 'Confirm Delete'}
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={() => setConfirming(false)}
        style={pill('#374151', '#f3f4f6')}
      >
        Keep
      </button>
    </span>
  )
}

const pill = (color: string, bg: string): React.CSSProperties => ({
  fontSize: 11,
  padding: '5px 10px',
  borderRadius: 999,
  border: 'none',
  cursor: 'pointer',
  fontWeight: 600,
  background: bg,
  color,
  lineHeight: 1.2,
  whiteSpace: 'nowrap',
})
