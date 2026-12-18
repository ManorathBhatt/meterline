import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { POST } from './route'
import { addDailySpendUsd, resetLimitState } from '@/lib/rate-limit'

const originalEnv = { ...process.env }

function makeRequest(body: unknown, ip = '1.2.3.4'): Request {
  return new Request('http://localhost/api/parse', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-forwarded-for': ip },
    body: JSON.stringify(body),
  })
}

describe('POST /api/parse', () => {
  beforeEach(() => {
    resetLimitState()
    process.env = { ...originalEnv }
    delete process.env.AI_INTAKE_ENABLED
    delete process.env.OPENAI_API_KEY
  })

  afterEach(() => {
    process.env = { ...originalEnv }
    vi.unstubAllGlobals()
  })

  it('falls back with AI_INTAKE_DISABLED when the flag is off', async () => {
    const res = await POST(makeRequest({ text: 'chat bot on GPT-6' }))
    expect(res.status).toBe(503)
    const data = await res.json()
    expect(data.code).toBe('AI_INTAKE_DISABLED')
  })

  it('falls back with MISSING_API_KEY when the key is missing', async () => {
    process.env.AI_INTAKE_ENABLED = 'true'
    const res = await POST(makeRequest({ text: 'chat bot on GPT-6' }))
    expect(res.status).toBe(503)
    const data = await res.json()
    expect(data.code).toBe('MISSING_API_KEY')
  })

  it('rejects an empty or oversized text body', async () => {
    process.env.AI_INTAKE_ENABLED = 'true'
    process.env.OPENAI_API_KEY = 'test-key'
    const res = await POST(makeRequest({ text: '' }))
    expect(res.status).toBe(400)
    const data = await res.json()
    expect(data.code).toBe('SCHEMA_MISMATCH')
  })

  it('returns validated lines on a good provider response', async () => {
    process.env.AI_INTAKE_ENABLED = 'true'
    process.env.OPENAI_API_KEY = 'test-key'
    const line = {
      taskType: 'chat',
      currentModelId: 'gpt-6.3-astra',
      requestsPerMonth: 40000,
      inputTokensPerRequest: 1200,
      outputTokensPerRequest: 300,
      requiredQuality: 'mid',
      cacheablePrefixPct: 0.6,
      batchEligiblePct: 0,
      routablePct: 0.3,
    }
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ lines: [line] }) } }] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    )
    const res = await POST(makeRequest({ text: 'Support bot on GPT-6.3 Astra, 40k chats a month' }))
    expect(res.status).toBe(200)
    const data = await res.json()
    expect(data.lines).toHaveLength(1)
    expect(data.lines[0].currentModelId).toBe('gpt-6.3-astra')
  })

  it('returns AI_SCHEMA_MISMATCH when provider JSON fails the schema', async () => {
    process.env.AI_INTAKE_ENABLED = 'true'
    process.env.OPENAI_API_KEY = 'test-key'
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ lines: [{ taskType: 'nope' }] }) } }] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    )
    const res = await POST(makeRequest({ text: 'some workload' }))
    expect(res.status).toBe(502)
    const data = await res.json()
    expect(data.code).toBe('AI_SCHEMA_MISMATCH')
  })

  it('returns DAILY_CAP_REACHED when the daily cap would be passed', async () => {
    process.env.AI_INTAKE_ENABLED = 'true'
    process.env.OPENAI_API_KEY = 'test-key'
    addDailySpendUsd(5)
    const res = await POST(makeRequest({ text: 'workload' }))
    expect(res.status).toBe(429)
    const data = await res.json()
    expect(data.code).toBe('DAILY_CAP_REACHED')
  })

  it('rate limits repeated requests from the same IP', async () => {
    process.env.AI_INTAKE_ENABLED = 'true'
    process.env.OPENAI_API_KEY = 'test-key'
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(JSON.stringify({ choices: [{ message: { content: '{"lines":[]}' } }] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    )
    for (let i = 0; i < 5; i++) {
      await POST(makeRequest({ text: 'workload' }, '9.9.9.9'))
    }
    const res = await POST(makeRequest({ text: 'workload' }, '9.9.9.9'))
    expect(res.status).toBe(429)
    const data = await res.json()
    expect(data.code).toBe('RATE_LIMITED')
  })
})
