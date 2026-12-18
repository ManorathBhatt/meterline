import { describe, it, expect, beforeEach } from 'vitest'
import {
  saveWorkload,
  loadWorkload,
  clearWorkload,
  saveAssumptions,
  loadAssumptions,
  clearAssumptions,
} from './storage'
import { DEFAULT_ASSUMPTIONS, WorkloadLine } from './schema'

const line: WorkloadLine = {
  id: '1',
  taskType: 'chat',
  currentModelId: 'gpt-6.2-sol',
  requestsPerMonth: 10,
  inputTokensPerRequest: 5,
  outputTokensPerRequest: 3,
  requiredQuality: 'mid',
  cacheablePrefixPct: 0,
  batchEligiblePct: 0,
  routablePct: 0,
}

describe('storage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('round-trips workload lines', () => {
    saveWorkload([line])
    expect(loadWorkload()).toEqual([line])
  })

  it('clears workload', () => {
    saveWorkload([line])
    clearWorkload()
    expect(loadWorkload()).toEqual([])
  })

  it('returns [] for corrupt saved workload', () => {
    localStorage.setItem('meterline-workload', '{not json')
    expect(loadWorkload()).toEqual([])
  })

  it('returns [] for saved workload that fails schema validation', () => {
    localStorage.setItem('meterline-workload', JSON.stringify([{ ...line, requestsPerMonth: -5 }]))
    expect(loadWorkload()).toEqual([])
  })

  it('round-trips assumptions and falls back to defaults', () => {
    saveAssumptions({ ...DEFAULT_ASSUMPTIONS, cacheHitRate: 0.5 })
    expect(loadAssumptions().cacheHitRate).toBe(0.5)
    clearAssumptions()
    expect(loadAssumptions()).toEqual(DEFAULT_ASSUMPTIONS)
  })
})
