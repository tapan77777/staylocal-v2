import { brand } from '@/lib/config'
import { FEEDBACK_BRANDING } from './branding'

export interface FeedbackInviteEmailInput {
  to: string
  customerName: string
  tripTitle: string
  tripLocation?: string
  feedbackUrl: string
}

export interface EmailDispatchResult {
  sent: boolean
  status: 'sent' | 'failed' | 'skipped'
  reason?: string
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

export function cloudflareEmailConfigured(
  env: Record<string, string | undefined> = process.env,
): boolean {
  return Boolean(
    env.CLOUDFLARE_ACCOUNT_ID?.trim() &&
      env.CLOUDFLARE_API_TOKEN?.trim() &&
      env.FEEDBACK_EMAIL_FROM?.trim(),
  )
}

export async function sendFeedbackInviteEmail(
  input: FeedbackInviteEmailInput,
  env: Record<string, string | undefined> = process.env,
): Promise<EmailDispatchResult> {
  const accountId = env.CLOUDFLARE_ACCOUNT_ID?.trim()
  const apiToken = env.CLOUDFLARE_API_TOKEN?.trim()
  const from = env.FEEDBACK_EMAIL_FROM?.trim()

  if (!accountId || !apiToken || !from) {
    return {
      sent: false,
      status: 'skipped',
      reason:
        'Cloudflare Email Service is not configured yet (set CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN, and FEEDBACK_EMAIL_FROM).',
    }
  }

  const firstName = input.customerName.trim().split(/\s+/)[0] || 'Traveller'
  const subject = `How was your ${input.tripTitle} with ${brand.name}?`
  const locationLine = input.tripLocation ? ` in ${input.tripLocation}` : ''

  const text = [
    `Hi ${firstName},`,
    '',
    `Thank you for travelling with ${brand.name} on ${input.tripTitle}${locationLine}!`,
    'We would love to hear how everything went (takes under 2 minutes).',
    'You can also turn your favourite trip photos into a branded StayLocal keepsake card inside the form.',
    '',
    `Share your feedback: ${input.feedbackUrl}`,
    '',
    `Warm regards,`,
    `${brand.name} Team`,
    `${FEEDBACK_BRANDING.instagramHandle} · ${brand.siteUrl}`,
  ].join('\n')

  const html = `
<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#fafaf8;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#1a1a1a;">
    <table width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px;">
      <tr>
        <td align="center">
          <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #eae8e4;border-radius:16px;padding:32px;">
            <tr>
              <td>
                <p style="margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#0d6b50;">
                  ${escapeHtml(brand.name)} · Trip Completed
                </p>
                <h1 style="margin:0 0 12px;font-size:24px;line-height:1.25;color:#1a1a1a;">
                  Hi ${escapeHtml(firstName)}, how was your ${escapeHtml(input.tripTitle)}?
                </h1>
                <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#555555;">
                  Thank you for exploring${escapeHtml(locationLine)} with us. Your honest review takes under 2 minutes and helps future travellers choose with confidence.
                </p>
                <p style="margin:0 0 24px;font-size:14px;line-height:1.6;color:#555555;">
                  Optionally, you can also upload trip photos in our Travel Keepsake Studio to create a custom ${escapeHtml(brand.name)} card to share on Instagram or WhatsApp.
                </p>
                <p style="margin:0 0 24px;">
                  <a href="${escapeHtml(input.feedbackUrl)}" style="display:inline-block;background:#1d9e75;color:#ffffff;text-decoration:none;font-weight:700;font-size:15px;padding:13px 24px;border-radius:12px;">
                    Share Feedback &rarr;
                  </a>
                </p>
                <p style="margin:0;font-size:12px;line-height:1.5;color:#777777;">
                  Or copy this link into your browser:<br />
                  <a href="${escapeHtml(input.feedbackUrl)}" style="color:#0d6b50;word-break:break-all;">${escapeHtml(input.feedbackUrl)}</a>
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`.trim()

  try {
    const endpoint = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/email/sending/send`
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: input.to,
        subject,
        html,
        text,
      }),
    })

    const data = (await response.json().catch(() => null)) as
      | { success?: boolean; errors?: Array<{ message?: string }> }
      | null

    if (!response.ok || (data && data.success === false)) {
      const apiMsg = data?.errors?.[0]?.message || `Cloudflare API returned status ${response.status}.`
      return { sent: false, status: 'failed', reason: apiMsg }
    }

    return { sent: true, status: 'sent' }
  } catch (error) {
    return {
      sent: false,
      status: 'failed',
      reason: error instanceof Error ? error.message : 'Network error sending email via Cloudflare.',
    }
  }
}
