import { describe, it, expect } from 'vitest'
import {
  WorkloadLineSchema,
  TaskTypeSchema,
  AssumptionsSchema,
  DEFAULT_ASSUMPTIONS,
  AIParseResponseSchema,
  LeadSchema,
  MAX_INTAKE_CHARS,
  AIParseRequestSchema,
} from './schema'

const validLine = {
  id: 'test-1',
  taskType: 'chat',
  currentModelId: 'gpt-6.2-sol',
  requestsPerMonth: 1000,
  inputTokensPerRequest: 1000,
  outputTokensPerRequest: 500,
  requiredQuality: 'mid',
  cacheablePrefixPct: 0.5,
  batchEligiblePct: 0.0,
  routablePct: 0.3,
}

describe('schema', () => {
  it('accepts a valid workload line', () => {
    expect(WorkloadLineSchema.safeParse(validLine).success).toBe(true)
  })

  it('rejects invalid taskType', () => {
    expect(TaskTypeSchema.safeParse('not-a-type').success).toBe(false)
  })

  it('rejects negative requests', () => {
    const r = WorkloadLineSchema.safeParse({ ...validLine, requestsPerMonth: -1 })
    expect(r.success).toBe(false)
  })

  it('rejects percentages above 1', () => {
    const r = WorkloadLineSchema.safeParse({ ...validLine, cacheablePrefixPct: 1.5 })
    expect(r.success).toBe(false)
  })

  it('default assumptions are valid', () => {
    expect(AssumptionsSchema.safeParse(DEFAULT_ASSUMPTIONS).success).toBe(true)
  })
})

describe('AI output validation', () => {
  const validAI = {
    lines: [
      {
        taskType: 'chat',
        currentModelId: 'gpt-6.3-astra',
        requestsPerMonth: 40000,
        inputTokensPerRequest: 1200,
        outputTokensPerRequest: 300,
        requiredQuality: 'mid',
        cacheablePrefixPct: 0.6,
        batchEligiblePct: 0,
        routablePct: 0.3,
      },
    ],
  }

  it('accepts valid AI output', () => {
    expect(AIParseResponseSchema.safeParse(validAI).success).toBe(true)
  })

  it('rejects malformed AI output: bare array instead of object', () => {
    expect(AIParseResponseSchema.safeParse(validAI.lines).success).toBe(false)
  })

  it('rejects malformed AI output: bad task type', () => {
    const bad = { lines: [{ ...validAI.lines[0], taskType: 'translation' }] }
    expect(AIParseResponseSchema.safeParse(bad).success).toBe(false)
  })

  it('rejects malformed AI output: percentage as 50 instead of 0.5', () => {
    const bad = { lines: [{ ...validAI.lines[0], cacheablePrefixPct: 50 }] }
    expect(AIParseResponseSchema.safeParse(bad).success).toBe(false)
  })

  it('rejects malformed AI output: empty lines array', () => {
    expect(AIParseResponseSchema.safeParse({ lines: [] }).success).toBe(false)
  })

  it('rejects malformed AI output: missing required field', () => {
    const { routablePct: _routablePct, ...rest } = validAI.lines[0]
    void _routablePct
    expect(AIParseResponseSchema.safeParse({ lines: [rest] }).success).toBe(false)
  })

  it('rejects intake text longer than the maximum', () => {
    const longText = 'a'.repeat(MAX_INTAKE_CHARS + 1)
    expect(AIParseRequestSchema.safeParse({ text: longText }).success).toBe(false)
  })
})

describe('lead schema', () => {
  it('accepts a valid lead', () => {
    const r = LeadSchema.safeParse({
      email: 'founder@example.com',
      company: 'Acme',
      role: 'CTO',
      spendBand: '500_2000',
      reportUrl: 'https://meterline.example/results?workload=abc',
      monthlySavings: 420,
    })
    expect(r.success).toBe(true)
  })

  it('rejects an invalid email', () => {
    const r = LeadSchema.safeParse({
      email: 'not-an-email',
      reportUrl: 'https://meterline.example/results?workload=abc',
    })
    expect(r.success).toBe(false)
  })

  it('accepts a filled honeypot field so the route can drop it', () => {
    const r = LeadSchema.safeParse({
      email: 'founder@example.com',
      reportUrl: 'https://meterline.example/results?workload=abc',
      website: 'http://spam.example',
    })
    expect(r.success).toBe(true)
  })
})
