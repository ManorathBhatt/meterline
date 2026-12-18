// PURE cost engine — no fetch, no LLM, no I/O.
// Deterministic: same input => same output.
import { WorkloadLine, Assumptions, Model } from './schema'
import { getModelById, getCheapestQualifyingModel, lineCostOnModel } from './models'

export interface Bucket {
  modelId: string
  requestShare: number
}

export interface LineBuckets {
  line: WorkloadLine
  buckets: Bucket[]
  effectiveModelId: string
}

export interface LeverResult {
  lever: string
  label: string
  savings: number
  detail: string
}

export interface LineResult {
  line: WorkloadLine
  currentModelId: string
  recommendedModelIds: string[]
  baselineCost: number
  optimizedCost: number
  savings: number
  reason: string
}

export interface EngineOutput {
  baseline: number
  optimized: number
  monthlySavings: number
  annualSavings: number
  savingsPct: number
  leverSavings: LeverResult[]
  invariantOk: boolean
  lines: LineResult[]
  buckets: LineBuckets[]
}

function cachingSavings(line: WorkloadLine, model: Model, cacheHitRate: number): number {
  if (line.cacheablePrefixPct <= 0 || cacheHitRate <= 0) return 0
  if (model.inputPricePerMTok <= model.cacheReadPricePerMTok) return 0
  const cacheableInput = line.cacheablePrefixPct * line.inputTokensPerRequest
  return (
    (line.requestsPerMonth *
      cacheableInput *
      cacheHitRate *
      (model.inputPricePerMTok - model.cacheReadPricePerMTok)) /
    1e6
  )
}

/**
 * Batch pricing applies to the batchEligiblePct share of the cost that is
 * still left after caching. This prevents double-counting cached tokens.
 */
function batchSavings(line: WorkloadLine, model: Model, remainingCost: number): number {
  if (line.batchEligiblePct <= 0 || model.batchDiscount <= 0) return 0
  return remainingCost * line.batchEligiblePct * model.batchDiscount
}

interface LineStepResult {
  line: WorkloadLine
  buckets: Bucket[]
  effectiveModelId: string
  baselineCost: number
  routingSavings: number
  downgradeSavings: number
  cachingSavings: number
  batchSavings: number
  committedSavings: number
  optimizedCost: number
  reason: string
}

function processLine(line: WorkloadLine, assumptions: Assumptions): LineStepResult {
  const currentModel = getModelById(line.currentModelId)
  if (!currentModel) {
    return {
      line,
      buckets: [{ modelId: line.currentModelId, requestShare: 1 }],
      effectiveModelId: line.currentModelId,
      baselineCost: 0,
      routingSavings: 0,
      downgradeSavings: 0,
      cachingSavings: 0,
      batchSavings: 0,
      committedSavings: 0,
      optimizedCost: 0,
      reason: `Unknown model "${line.currentModelId}". Pick a model from the catalog to compute cost.`,
    }
  }

  const baselineCost = lineCostOnModel(line, currentModel)
  const target = getCheapestQualifyingModel(line)
  const targetCost = target ? lineCostOnModel(line, target) : Infinity
  const switchToTarget = Boolean(
    target && target.id !== currentModel.id && targetCost < baselineCost - 1e-12,
  )

  const effectiveModel = switchToTarget && target ? target : currentModel
  const effectiveCost = switchToTarget ? targetCost : baselineCost

  // Lever 2: model selection. Routing gets the routable share of the saving;
  // downgrade gets the rest. Both point at the same cheapest qualifying model,
  // so the final recommendation is one model and no request is counted twice.
  const modelSavings = baselineCost - effectiveCost
  const routingSavings = modelSavings * line.routablePct
  const downgradeSavings = modelSavings * (1 - line.routablePct)

  // Lever 3: prompt caching on the effective model. If the provider does not
  // stack batch and caching (Groq), caching applies only to the non-batch
  // share, and batch applies to the full batch share.
  const fullCaching = cachingSavings(line, effectiveModel, assumptions.cacheHitRate)
  const caching = effectiveModel.batchStacksWithCaching
    ? fullCaching
    : fullCaching * (1 - line.batchEligiblePct)
  const afterCaching = effectiveCost - caching

  // Lever 4: batch pricing. For stacking providers it applies to the cost
  // left after caching. For non-stacking providers it applies to the full
  // batch share, with no caching on that share.
  const batch = effectiveModel.batchStacksWithCaching
    ? batchSavings(line, effectiveModel, afterCaching)
    : effectiveCost * line.batchEligiblePct * effectiveModel.batchDiscount
  const afterBatch = afterCaching - batch

  // Lever 5: committed capacity, flat discount applied last.
  const committed = afterBatch * assumptions.committedCapacityDiscount
  const optimizedCost = afterBatch - committed

  let reason: string
  if (switchToTarget && target) {
    reason = `Switch from ${currentModel.displayName} to ${target.displayName}: cheapest model that meets your "${line.requiredQuality}" quality requirement for ${line.taskType}.`
  } else if (target && target.id === currentModel.id) {
    reason = `${currentModel.displayName} is already the cheapest model that meets your "${line.requiredQuality}" requirement for ${line.taskType}. Savings come from caching, batch, and committed capacity.`
  } else if (target) {
    reason = `${currentModel.displayName} is already cheaper than the other models that meet your "${line.requiredQuality}" requirement for ${line.taskType}.`
  } else {
    reason = `No catalog model meets your "${line.requiredQuality}" requirement for ${line.taskType}. Keep ${currentModel.displayName}.`
  }

  return {
    line,
    buckets: [{ modelId: effectiveModel.id, requestShare: 1 }],
    effectiveModelId: effectiveModel.id,
    baselineCost,
    routingSavings,
    downgradeSavings,
    cachingSavings: caching,
    batchSavings: batch,
    committedSavings: committed,
    optimizedCost,
    reason,
  }
}

export function computeEngine(lines: WorkloadLine[], assumptions: Assumptions): EngineOutput {
  const steps = lines.map((line) => processLine(line, assumptions))

  const baseline = steps.reduce((sum, s) => sum + s.baselineCost, 0)
  const optimized = steps.reduce((sum, s) => sum + s.optimizedCost, 0)
  const monthlySavings = baseline - optimized

  const routingTotal = steps.reduce((sum, s) => sum + s.routingSavings, 0)
  const downgradeTotal = steps.reduce((sum, s) => sum + s.downgradeSavings, 0)
  const cachingTotal = steps.reduce((sum, s) => sum + s.cachingSavings, 0)
  const batchTotal = steps.reduce((sum, s) => sum + s.batchSavings, 0)
  const committedTotal = steps.reduce((sum, s) => sum + s.committedSavings, 0)

  const leverSavings: LeverResult[] = [
    {
      lever: 'downgrade',
      label: 'Model downgrade',
      savings: downgradeTotal,
      detail: 'Move the non-routed share to the cheapest qualifying model',
    },
    {
      lever: 'routing',
      label: 'Smart routing',
      savings: routingTotal,
      detail: 'Send the routable share to the cheapest qualifying model',
    },
    {
      lever: 'caching',
      label: 'Prompt caching',
      savings: cachingTotal,
      detail: 'Cache the repeated prefix at the cache-read price',
    },
    {
      lever: 'batch-pricing',
      label: 'Batch pricing',
      savings: batchTotal,
      detail: 'Apply the batch discount to the share that can wait 24h',
    },
    {
      lever: 'committed-capacity',
      label: 'Committed capacity',
      savings: committedTotal,
      detail: 'Flat Meterline discount applied last',
    },
  ]

  const sumSavings = leverSavings.reduce((sum, l) => sum + l.savings, 0)
  const invariantOk = Math.abs(sumSavings - monthlySavings) < 1e-6

  const lineResults: LineResult[] = steps.map((s) => ({
    line: s.line,
    currentModelId: s.line.currentModelId,
    recommendedModelIds: Array.from(new Set(s.buckets.map((b) => b.modelId))),
    baselineCost: s.baselineCost,
    optimizedCost: s.optimizedCost,
    savings: s.baselineCost - s.optimizedCost,
    reason: s.reason,
  }))

  return {
    baseline,
    optimized,
    monthlySavings,
    annualSavings: monthlySavings * 12,
    savingsPct: baseline > 0 ? (monthlySavings / baseline) * 100 : 0,
    leverSavings,
    invariantOk,
    lines: lineResults,
    buckets: steps.map((s) => ({
      line: s.line,
      buckets: s.buckets,
      effectiveModelId: s.effectiveModelId,
    })),
  }
}

export function baselineCostForLine(line: WorkloadLine): number {
  const model = getModelById(line.currentModelId)
  if (!model) return 0
  return lineCostOnModel(line, model)
}
