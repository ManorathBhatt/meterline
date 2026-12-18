import { describe, it, expect } from 'vitest'
import {
  parseIntakeContent,
  normalizeIntakeLines,
  intakeLinesToWorkload,
  DEFAULT_INTAKE_MODEL_ID,
} from './intake'
import type { AIParseLine } from './schema'

const validLine: AIParseLine = {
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

describe('intake parsing', () => {
  it('parses valid JSON output', () => {
    const result = parseIntakeContent(JSON.stringify({ lines: [validLine] }))
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.lines).toHaveLength(1)
  })

  it('strips markdown code fences before parsing', () => {
    const raw = '```json\n' + JSON.stringify({ lines: [validLine] }) + '\n```'
    const result = parseIntakeContent(raw)
    expect(result.ok).toBe(true)
  })

  it('returns INVALID_AI_JSON for non-JSON text', () => {
    const result = parseIntakeContent('Sure! Here is your workload.')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.code).toBe('INVALID_AI_JSON')
  })

  it('returns AI_SCHEMA_MISMATCH for JSON that fails the schema', () => {
    const result = parseIntakeContent(JSON.stringify({ lines: [{ ...validLine, taskType: 'other' }] }))
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.code).toBe('AI_SCHEMA_MISMATCH')
  })

  it('replaces unknown model ids with the safe default', () => {
    const lines = normalizeIntakeLines([{ ...validLine, currentModelId: 'gpt-4o' }])
    expect(lines[0].currentModelId).toBe(DEFAULT_INTAKE_MODEL_ID)
  })

  it('keeps known model ids unchanged', () => {
    const lines = normalizeIntakeLines([validLine])
    expect(lines[0].currentModelId).toBe('gpt-6.3-astra')
  })

  it('adds unique ids when converting to workload lines', () => {
    const lines = intakeLinesToWorkload([validLine, validLine])
    expect(lines).toHaveLength(2)
    expect(lines[0].id).toBeTruthy()
    expect(lines[1].id).toBeTruthy()
    expect(lines[0].id).not.toBe(lines[1].id)
  })
})
