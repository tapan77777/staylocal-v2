export function formatWhatsAppDigits(phone = ''): string {
  const digits = (phone || '').replace(/\D/g, '')
  if (digits.length === 10) return `91${digits}`
  if (digits.length >= 11 && digits.length <= 15) return digits
  return ''
}

export function buildCustomerFeedbackWhatsAppMessage({
  customerName,
  tripTitle,
  feedbackUrl,
}: {
  customerName: string
  tripTitle: string
  feedbackUrl: string
}): string {
  const firstName = customerName.trim().split(/\s+/)[0] || 'there'
  return `Hi ${firstName}! Thank you for travelling with StayLocal on ${tripTitle}. We'd love your quick 2-minute feedback — and you can also create a custom StayLocal keepsake photo card here: ${feedbackUrl}`
}

export function buildCustomerFeedbackWhatsAppUrl({
  phone,
  customerName,
  tripTitle,
  feedbackUrl,
}: {
  phone: string
  customerName: string
  tripTitle: string
  feedbackUrl: string
}): string {
  const digits = formatWhatsAppDigits(phone)
  const message = buildCustomerFeedbackWhatsAppMessage({
    customerName,
    tripTitle,
    feedbackUrl,
  })
  const base = digits ? `https://wa.me/${digits}` : 'https://wa.me/'
  return `${base}?text=${encodeURIComponent(message)}`
}
