import { describe, it, expect } from 'vitest'
import { computeEngine, baselineCostForLine } from './cost-engine'
import { DEFAULT_ASSUMPTIONS, WorkloadLineSchema } from './schema'
import type { WorkloadLine, Assumptions } from './schema'

function makeLine(overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return WorkloadLineSchema.parse({
    id: 'test-1',
    taskType: 'chat',
    currentModelId: 'gpt-6.3-astra',
    requestsPerMonth: 1000,
    inputTokensPerRequest: 1000,
    outputTokensPerRequest: 500,
    requiredQuality: 'mid',
    cacheablePrefixPct: 0,
    batchEligiblePct: 0,
    routablePct: 0,
    ...overrides,
  })
}

const noCommitted: Assumptions = { ...DEFAULT_ASSUMPTIONS, committedCapacityDiscount: 0 }

function lever(result: ReturnType<typeof computeEngine>, name: string): number {
  return result.leverSavings.find((l) => l.lever === name)!.savings
}

describe('cost-engine baseline', () => {
  it('computes the exact expected baseline for a single line', () => {
    const line = makeLine()
    // gpt-6.3-astra: input $8.00, output $40.00
    // 1000 req * (1000*8 + 500*40) / 1e6 = 28.00
    expect(baselineCostForLine(line)).toBeCloseTo(28.0, 6)
  })

  it('returns zero baseline for an unknown model', () => {
    const line = {
      ...makeLine(),
      currentModelId: 'not-a-real-model',
    } as WorkloadLine
    expect(baselineCostForLine(line)).toBe(0)
  })
})

describe('cost-engine model selection', () => {
  const totalModelSavings = 28.0 - 0.45

  it('downgrade at routablePct = 0 moves all requests to the cheapest qualifying model', () => {
    const line = makeLine({ requiredQuality: 'mid', routablePct: 0 })
    const result = computeEngine([line], noCommitted)
    // Cheapest chat/mid model is mistral-small-4-0-26-03: 1000*(1000*0.15 + 500*0.60)/1e6 = 0.45
    expect(result.optimized).toBeCloseTo(0.45, 6)
    expect(lever(result, 'downgrade')).toBeCloseTo(totalModelSavings, 6)
    expect(lever(result, 'routing')).toBeCloseTo(0, 6)
    expect(result.lines[0].modelLever).toBe('downgrade')
    expect(result.lines[0].recommendedModelIds).toEqual(['mistral-small-4-0-26-03'])
    expect(result.buckets[0].buckets).toEqual([
      { modelId: 'mistral-small-4-0-26-03', requestShare: 1 },
    ])
  })

  it('routing keeps the non-routable share on the current model', () => {
    const line = makeLine({ requiredQuality: 'mid', routablePct: 0.3 })
    const result = computeEngine([line], noCommitted)
    expect(lever(result, 'routing')).toBeCloseTo(totalModelSavings * 0.3, 6)
    expect(lever(result, 'downgrade')).toBeCloseTo(0, 6)
    expect(result.lines[0].modelLever).toBe('routing')
    expect(result.lines[0].recommendedModelIds).toEqual([
      'gpt-6.3-astra',
      'mistral-small-4-0-26-03',
    ])
    const buckets = result.buckets[0].buckets
    expect(buckets).toHaveLength(2)
    expect(buckets[0].modelId).toBe('gpt-6.3-astra')
    expect(buckets[0].requestShare).toBeCloseTo(0.7, 6)
    expect(buckets[1].modelId).toBe('mistral-small-4-0-26-03')
    expect(buckets[1].requestShare).toBeCloseTo(0.3, 6)
    // 70% stays on the current model, 30% goes to the target.
    expect(result.optimized).toBeCloseTo(28.0 * 0.7 + 0.45 * 0.3, 6)
    expect(result.invariantOk).toBe(true)
  })

  it('routing and downgrade produce different numbers on the same input', () => {
    const routed = computeEngine(
      [makeLine({ requiredQuality: 'mid', routablePct: 0.3 })],
      noCommitted,
    )
    const downgraded = computeEngine(
      [makeLine({ requiredQuality: 'mid', routablePct: 0.8 })],
      noCommitted,
    )

    expect(lever(routed, 'routing')).toBeGreaterThan(0)
    expect(lever(routed, 'downgrade')).toBeCloseTo(0, 6)
    expect(lever(downgraded, 'routing')).toBeCloseTo(0, 6)
    expect(lever(downgraded, 'downgrade')).toBeCloseTo(totalModelSavings, 6)

    expect(routed.optimized).not.toBeCloseTo(downgraded.optimized, 4)
    expect(routed.optimized).toBeGreaterThan(downgraded.optimized)
    expect(downgraded.optimized).toBeCloseTo(0.45, 6)
    expect(routed.lines[0].modelLever).not.toBe(downgraded.lines[0].modelLever)
  })

  it('uses only one model lever per line across routable shares', () => {
    const cases: { routablePct: number; expected: 'routing' | 'downgrade' }[] = [
      { routablePct: 0, expected: 'downgrade' },
      { routablePct: 0.1, expected: 'routing' },
      { routablePct: 0.49, expected: 'routing' },
      { routablePct: 0.5, expected: 'downgrade' },
      { routablePct: 0.8, expected: 'downgrade' },
      { routablePct: 1, expected: 'downgrade' },
    ]

    for (const { routablePct, expected } of cases) {
      const result = computeEngine(
        [makeLine({ requiredQuality: 'mid', routablePct })],
        noCommitted,
      )
      const routing = lever(result, 'routing')
      const downgrade = lever(result, 'downgrade')
      expect(routing > 1e-9 && downgrade > 1e-9).toBe(false)
      expect(result.lines[0].modelLever).toBe(expected)
      expect(result.invariantOk).toBe(true)
      if (expected === 'routing') {
        expect(routing).toBeGreaterThan(0)
        expect(downgrade).toBeCloseTo(0, 6)
      } else {
        expect(downgrade).toBeGreaterThan(0)
        expect(routing).toBeCloseTo(0, 6)
      }
    }
  })

  it('routing savings = 0 when no cheaper qualifying model exists', () => {
    const line = makeLine({
      currentModelId: 'mistral-small-4-0-26-03',
      requiredQuality: 'mid',
      routablePct: 0.3,
    })
    const result = computeEngine([line], noCommitted)
    expect(lever(result, 'routing')).toBeCloseTo(0, 6)
    expect(lever(result, 'downgrade')).toBeCloseTo(0, 6)
    expect(result.lines[0].modelLever).toBe('none')
  })

  it('downgrade does NOT happen when no cheaper model meets requiredQuality', () => {
    // gpt-6-luna is cheap; the cheapest frontier chat model (mistral-large-4-0)
    // costs more, so the line must stay on gpt-6-luna.
    const line = makeLine({
      currentModelId: 'gpt-6-luna',
      requiredQuality: 'frontier',
      routablePct: 0.3,
    })
    const result = computeEngine([line], noCommitted)
    expect(lever(result, 'downgrade')).toBeCloseTo(0, 6)
    expect(lever(result, 'routing')).toBeCloseTo(0, 6)
    expect(result.lines[0].modelLever).toBe('none')
    expect(result.lines[0].recommendedModelIds).toEqual(['gpt-6-luna'])
  })
})

describe('cost-engine caching', () => {
  // mistral-large-4-0 is the cheapest frontier chat model, so model selection
  // does not change the line and caching can be tested in isolation.
  const base = makeLine({
    currentModelId: 'mistral-large-4-0',
    requiredQuality: 'frontier',
    cacheablePrefixPct: 0.5,
  })

  it('caching reduces cost by the expected amount', () => {
    const result = computeEngine([base], { ...noCommitted, cacheHitRate: 0.8 })
    // 1000 req * (0.5*1000) * 0.8 * (0.70 - 0.07) / 1e6 = 0.252
    expect(lever(result, 'caching')).toBeCloseTo(0.252, 6)
  })

  it('caching savings = 0 when cacheablePrefixPct = 0', () => {
    const line = makeLine({
      currentModelId: 'mistral-large-4-0',
      requiredQuality: 'frontier',
      cacheablePrefixPct: 0,
    })
    const result = computeEngine([line], { ...noCommitted, cacheHitRate: 0.8 })
    expect(lever(result, 'caching')).toBeCloseTo(0, 6)
  })

  it('caching savings = 0 when cacheHitRate = 0', () => {
    const result = computeEngine([base], { ...noCommitted, cacheHitRate: 0 })
    expect(lever(result, 'caching')).toBeCloseTo(0, 6)
  })

  it('caching savings = 0 when the provider lists no cached input price (Mistral Small 4)', () => {
    const line = makeLine({
      currentModelId: 'mistral-small-4-0-26-03',
      requiredQuality: 'mid',
      cacheablePrefixPct: 0.5,
    })
    const result = computeEngine([line], { ...noCommitted, cacheHitRate: 0.8 })
    expect(lever(result, 'caching')).toBeCloseTo(0, 6)
  })
})

describe('cost-engine batch pricing', () => {
  const base = makeLine({
    currentModelId: 'mistral-large-4-0',
    requiredQuality: 'frontier',
    batchEligiblePct: 0.5,
  })

  it('batch savings = 0 when batchEligiblePct = 0', () => {
    const line = makeLine({
      currentModelId: 'mistral-large-4-0',
      requiredQuality: 'frontier',
      batchEligiblePct: 0,
    })
    const result = computeEngine([line], noCommitted)
    expect(lever(result, 'batch-pricing')).toBeCloseTo(0, 6)
  })

  it('batch applies the discount to the batch-eligible share only', () => {
    const result = computeEngine([base], noCommitted)
    // baseline 1.75 * 0.5 eligible * 0.5 discount = 0.4375
    expect(lever(result, 'batch-pricing')).toBeCloseTo(0.4375, 6)
  })

  it('batch applies to the cost left after caching (no double-counting)', () => {
    const line = makeLine({
      currentModelId: 'mistral-large-4-0',
      requiredQuality: 'frontier',
      cacheablePrefixPct: 0.5,
      batchEligiblePct: 0.5,
    })
    const result = computeEngine([line], { ...noCommitted, cacheHitRate: 0.8 })
    // baseline 1.75, caching 0.252, remaining 1.498
    // batch = 1.498 * 0.5 * 0.5 = 0.3745 (NOT 0.4375, which would double-count)
    expect(lever(result, 'caching')).toBeCloseTo(0.252, 6)
    expect(lever(result, 'batch-pricing')).toBeCloseTo(0.3745, 6)
    expect(lever(result, 'batch-pricing')).not.toBeCloseTo(0.4375, 4)
  })

  it('batch savings = 0 for a provider with no batch discount (DeepSeek)', () => {
    const line = makeLine({
      currentModelId: 'deepseek-v4-pro',
      requiredQuality: 'frontier',
      taskType: 'code',
      batchEligiblePct: 0.5,
    })
    const result = computeEngine([line], noCommitted)
    expect(lever(result, 'batch-pricing')).toBeCloseTo(0, 6)
  })

  it('does not stack batch and caching for Groq', () => {
    // openai/gpt-oss-120b is not the cheapest frontier chat model, so model
    // selection does not change the line and caching/batch can be tested.
    const line = makeLine({
      currentModelId: 'openai/gpt-oss-120b',
      requiredQuality: 'frontier',
      cacheablePrefixPct: 0.5,
      batchEligiblePct: 0.5,
    })
    const result = computeEngine([line], { ...noCommitted, cacheHitRate: 0.8 })
    // baseline 0.685. Full caching = 0.064, but caching applies only to the
    // non-batch share (0.5): 0.032. Batch = 0.685 * 0.5 * 0.5 = 0.17125.
    expect(lever(result, 'caching')).toBeCloseTo(0.032, 6)
    expect(lever(result, 'batch-pricing')).toBeCloseTo(0.17125, 6)
    expect(result.invariantOk).toBe(true)
  })
})

describe('cost-engine committed capacity and invariant', () => {
  it('committed capacity applies a flat discount last', () => {
    const line = makeLine({
      currentModelId: 'mistral-large-4-0',
      requiredQuality: 'frontier',
      cacheablePrefixPct: 0.5,
      batchEligiblePct: 0.5,
    })
    const result = computeEngine([line], { ...DEFAULT_ASSUMPTIONS, cacheHitRate: 0.8 })
    // after caching and batch: 1.75 - 0.252 - 0.3745 = 1.1235
    // committed = 1.1235 * 0.20 = 0.2247
    expect(lever(result, 'committed-capacity')).toBeCloseTo(0.2247, 6)
    expect(result.optimized).toBeCloseTo(1.1235 - 0.2247, 6)
  })

  it('stacked levers satisfy the invariant (sum of lever savings == baseline - optimized)', () => {
    const line = makeLine({
      cacheablePrefixPct: 0.5,
      batchEligiblePct: 0.3,
      routablePct: 0.3,
    })
    const result = computeEngine([line], { ...DEFAULT_ASSUMPTIONS, cacheHitRate: 0.8 })
    expect(result.invariantOk).toBe(true)
    const sum = result.leverSavings.reduce((s, l) => s + l.savings, 0)
    expect(sum).toBeCloseTo(result.baseline - result.optimized, 6)
    expect(result.monthlySavings).toBeCloseTo(result.baseline - result.optimized, 6)
    expect(result.annualSavings).toBeCloseTo(result.monthlySavings * 12, 6)
  })

  it('invariant holds across multiple lines with different configs', () => {
    const lines = [
      makeLine({ id: '1', cacheablePrefixPct: 0.3, batchEligiblePct: 0.2, routablePct: 0.3 }),
      makeLine({
        id: '2',
        taskType: 'code',
        currentModelId: 'claude-fable-5-2',
        requestsPerMonth: 500,
        inputTokensPerRequest: 2000,
        outputTokensPerRequest: 800,
        requiredQuality: 'mid',
        cacheablePrefixPct: 0.7,
        batchEligiblePct: 0.1,
        routablePct: 0.5,
      }),
    ]
    const result = computeEngine(lines, { ...DEFAULT_ASSUMPTIONS, cacheHitRate: 0.8 })
    expect(result.invariantOk).toBe(true)
    expect(result.lines).toHaveLength(2)
  })

  it('does not double-count two lines that use the same model', () => {
    const lines = [
      makeLine({ id: 'a', requestsPerMonth: 1000 }),
      makeLine({ id: 'b', requestsPerMonth: 1000 }),
    ]
    const result = computeEngine(lines, noCommitted)
    expect(result.baseline).toBeCloseTo(56.0, 6)
    expect(result.optimized).toBeCloseTo(0.9, 6)
    expect(result.invariantOk).toBe(true)
  })

  it('handles zero tokens and zero requests without NaN or negative savings', () => {
    const zeroTokens = makeLine({ inputTokensPerRequest: 0, outputTokensPerRequest: 0 })
    const zeroRequests = makeLine({ requestsPerMonth: 0 })
    const result = computeEngine([zeroTokens, zeroRequests], DEFAULT_ASSUMPTIONS)
    expect(result.baseline).toBe(0)
    expect(result.optimized).toBe(0)
    expect(result.monthlySavings).toBe(0)
    expect(result.savingsPct).toBe(0)
    expect(result.invariantOk).toBe(true)
  })

  it('never produces negative optimized cost', () => {
    const line = makeLine({
      cacheablePrefixPct: 1,
      batchEligiblePct: 1,
      routablePct: 1,
    })
    const result = computeEngine([line], {
      cacheHitRate: 1,
      routablePctDefault: 0.3,
      batchEligiblePctDefault: 0,
      committedCapacityDiscount: 1,
    })
    expect(result.optimized).toBeGreaterThanOrEqual(0)
    expect(result.invariantOk).toBe(true)
  })
})
