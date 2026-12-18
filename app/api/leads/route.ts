import { NextResponse } from 'next/server'
import { LeadSchema } from '@/lib/schema'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'

const RATE_LIMIT = 5
const RATE_WINDOW_MS = 10 * 60_000

function fail(status: number, error: string, code: string, headers?: HeadersInit) {
  return NextResponse.json({ error, code }, { status, headers })
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

export const runtime = 'nodejs'

export async function POST(req: Request): Promise<NextResponse> {
  const ip = getClientIp(req)
  const limit = checkRateLimit(`leads:${ip}`, RATE_LIMIT, RATE_WINDOW_MS)
  if (!limit.allowed) {
    return fail(429, 'Too many requests. Try again later.', 'RATE_LIMITED', {
      'Retry-After': String(limit.retryAfterSec),
    })
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return fail(400, 'Invalid JSON body.', 'INVALID_JSON')
  }

  const parsed = LeadSchema.safeParse(body)
  if (!parsed.success) {
    return fail(400, 'Check the email and form fields.', 'SCHEMA_MISMATCH')
  }

  const lead = parsed.data

  // Honeypot: bots fill hidden fields. Pretend success and store nothing.
  if (lead.website && lead.website.length > 0) {
    return NextResponse.json({ ok: true, emailSent: false })
  }

  const supabaseUrl = process.env.SUPABASE_URL
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!supabaseUrl || !supabaseKey) {
    return fail(
      503,
      'Lead storage is not configured yet. Copy the report link above instead.',
      'STORAGE_NOT_CONFIGURED',
    )
  }

  try {
    const insertRes = await fetch(`${supabaseUrl.replace(/\/$/, '')}/rest/v1/leads`, {
      method: 'POST',
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({
        email: lead.email,
        company: lead.company || null,
        role: lead.role || null,
        spend_band: lead.spendBand || null,
        report_url: lead.reportUrl,
        monthly_savings: lead.monthlySavings ?? null,
      }),
    })

    if (!insertRes.ok) {
      return fail(502, 'Could not save your email. Copy the report link instead.', 'STORAGE_ERROR')
    }
  } catch {
    return fail(502, 'Could not save your email. Copy the report link instead.', 'STORAGE_ERROR')
  }

  let emailSent = false
  const resendKey = process.env.RESEND_API_KEY
  if (resendKey) {
    const from = process.env.RESEND_FROM_EMAIL || 'Meterline <onboarding@resend.dev>'
    const safeUrl = escapeHtml(lead.reportUrl)
    try {
      const emailRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to: [lead.email],
          subject: 'Your Meterline LLM cost report',
          html: `<div style="font-family:sans-serif;line-height:1.5">
  <h2>Your Meterline report is ready</h2>
  <p>Open your saved report here:</p>
  <p><a href="${safeUrl}">${safeUrl}</a></p>
  <p>This link contains only your workload and savings. It does not contain your email or company name.</p>
  <p>— Meterline</p>
</div>`,
        }),
      })
      emailSent = emailRes.ok
    } catch {
      emailSent = false
    }
  }

  return NextResponse.json({ ok: true, emailSent })
}
