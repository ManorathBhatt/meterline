import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { POST } from './route'
import { resetLimitState } from '@/lib/rate-limit'

const originalEnv = { ...process.env }

const validLead = {
  email: 'founder@example.com',
  company: 'Acme',
  role: 'CTO',
  spendBand: '500_2000',
  reportUrl: 'https://meterline.example/results?workload=abc',
  monthlySavings: 420,
}

function makeRequest(body: unknown, ip = '1.2.3.4'): Request {
  return new Request('http://localhost/api/leads', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-forwarded-for': ip },
    body: JSON.stringify(body),
  })
}

describe('POST /api/leads', () => {
  beforeEach(() => {
    resetLimitState()
    process.env = { ...originalEnv }
    delete process.env.SUPABASE_URL
    delete process.env.SUPABASE_SERVICE_ROLE_KEY
    delete process.env.RESEND_API_KEY
  })

  afterEach(() => {
    process.env = { ...originalEnv }
    vi.unstubAllGlobals()
  })

  it('rejects an invalid email', async () => {
    const res = await POST(makeRequest({ ...validLead, email: 'not-an-email' }))
    expect(res.status).toBe(400)
    const data = await res.json()
    expect(data.code).toBe('SCHEMA_MISMATCH')
  })

  it('drops a filled honeypot without storing or sending', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const res = await POST(makeRequest({ ...validLead, website: 'http://spam.example' }))
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: true, emailSent: false })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('returns STORAGE_NOT_CONFIGURED when Supabase env is missing', async () => {
    const res = await POST(makeRequest(validLead))
    expect(res.status).toBe(503)
    const data = await res.json()
    expect(data.code).toBe('STORAGE_NOT_CONFIGURED')
  })

  it('stores the lead and sends the report email when configured', async () => {
    process.env.SUPABASE_URL = 'https://example.supabase.co'
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-key'
    process.env.RESEND_API_KEY = 'resend-key'
    const fetchMock = vi.fn(
      async () =>
        new Response(JSON.stringify({ id: 1 }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
    )
    vi.stubGlobal('fetch', fetchMock)
    const res = await POST(makeRequest(validLead))
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: true, emailSent: true })
    expect(fetchMock).toHaveBeenCalledTimes(2)
    const calls = fetchMock.mock.calls as unknown as [string, RequestInit][]
    expect(calls[0][0]).toContain('/rest/v1/leads')
    expect(calls[1][0]).toContain('api.resend.com')
  })

  it('rate limits repeated requests from the same IP', async () => {
    for (let i = 0; i < 5; i++) {
      await POST(makeRequest(validLead, '8.8.8.8'))
    }
    const res = await POST(makeRequest(validLead, '8.8.8.8'))
    expect(res.status).toBe(429)
    const data = await res.json()
    expect(data.code).toBe('RATE_LIMITED')
  })
})
