// PURE cost engine — no fetch, no LLM, no I/O.
// Deterministic: same input => same output.
import type { WorkloadLine, Assumptions, Model } from './schema'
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

export type ModelLever = 'none' | 'routing' | 'downgrade'

export interface LineResult {
  line: WorkloadLine
  currentModelId: string
  recommendedModelIds: string[]
  modelLever: ModelLever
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

// At or above this routable share, the line downgrades all requests.
// Below it (and above 0), the line routes only the routable share.
const ROUTING_DOWNGRADE_THRESHOLD = 0.5

interface PlannedBucket {
  model: Model
  share: number
}

interface ModelPlan {
  buckets: PlannedBucket[]
  modelLever: ModelLever
  routingSavings: number
  downgradeSavings: number
  reason: string
}

function planModelLever(
  line: WorkloadLine,
  currentModel: Model,
  target: Model | undefined,
  baselineCost: number,
  targetCost: number,
): ModelPlan {
  const switchToTarget = Boolean(
    target && target.id !== currentModel.id && targetCost < baselineCost - 1e-12,
  )

  if (!switchToTarget || !target) {
    let reason: string
    if (target && target.id === currentModel.id) {
      reason = `${currentModel.displayName} is already the cheapest model that meets your "${line.requiredQuality}" requirement for ${line.taskType}. Savings come from caching, batch, and committed capacity.`
    } else if (target) {
      reason = `${currentModel.displayName} is already cheaper than the other models that meet your "${line.requiredQuality}" requirement for ${line.taskType}.`
    } else {
      reason = `No catalog model meets your "${line.requiredQuality}" requirement for ${line.taskType}. Keep ${currentModel.displayName}.`
    }
    return {
      buckets: [{ model: currentModel, share: 1 }],
      modelLever: 'none',
      routingSavings: 0,
      downgradeSavings: 0,
      reason,
    }
  }

  const modelSavings = baselineCost - targetCost
  const routablePct = Math.round(line.routablePct * 100)

  // Rule: pick one model lever per line.
  // - Downgrade at 0% routable (routing cannot save anything) or at 50%+.
  // - Routing only when the routable share is above 0% and below 50%.
  if (line.routablePct <= 0 || line.routablePct >= ROUTING_DOWNGRADE_THRESHOLD) {
    const reason =
      line.routablePct <= 0
        ? `Downgrade all requests from ${currentModel.displayName} to ${target.displayName}: no requests are routable, and ${target.displayName} is the cheapest model that meets your "${line.requiredQuality}" requirement for ${line.taskType}.`
        : `Downgrade all requests from ${currentModel.displayName} to ${target.displayName}: the routable share is ${routablePct}%, so full downgrade is chosen over partial routing. ${target.displayName} is the cheapest model that meets your "${line.requiredQuality}" requirement for ${line.taskType}.`
    return {
      buckets: [{ model: target, share: 1 }],
      modelLever: 'downgrade',
      routingSavings: 0,
      downgradeSavings: modelSavings,
      reason,
    }
  }

  const stayShare = 1 - line.routablePct
  const reason = `Route ${routablePct}% of requests from ${currentModel.displayName} to ${target.displayName}, the cheapest model that meets your "${line.requiredQuality}" requirement for ${line.taskType}. Keep the other ${Math.round(stayShare * 100)}% on ${currentModel.displayName}. The routable share is below 50%, so partial routing is chosen instead of a full downgrade.`
  return {
    buckets: [
      { model: currentModel, share: stayShare },
      { model: target, share: line.routablePct },
    ],
    modelLever: 'routing',
    routingSavings: modelSavings * line.routablePct,
    downgradeSavings: 0,
    reason,
  }
}

interface LineStepResult {
  line: WorkloadLine
  buckets: Bucket[]
  effectiveModelId: string
  modelLever: ModelLever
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
      modelLever: 'none',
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
  const plan = planModelLever(line, currentModel, target, baselineCost, targetCost)

  // Lever 2: one model lever per line. Downgrade moves 100% of requests to the
  // target. Routing moves only routablePct and keeps the rest on the current
  // model. Both map to separate buckets, so the cost is exact and no request
  // is counted twice.
  let modelCost = 0
  let caching = 0
  let batch = 0
  for (const bucket of plan.buckets) {
    const bucketBase = lineCostOnModel(line, bucket.model) * bucket.share
    modelCost += bucketBase

    // Lever 3: prompt caching on each bucket's model. If the provider does not
    // stack batch and caching (Groq), caching applies only to the non-batch
    // share, and batch applies to the full batch share.
    const fullBucketCaching = cachingSavings(line, bucket.model, assumptions.cacheHitRate) * bucket.share
    const bucketCaching = bucket.model.batchStacksWithCaching
      ? fullBucketCaching
      : fullBucketCaching * (1 - line.batchEligiblePct)
    caching += bucketCaching
    const afterBucketCaching = bucketBase - bucketCaching

    // Lever 4: batch pricing. For stacking providers it applies to the cost
    // left after caching. For non-stacking providers it applies to the full
    // batch share, with no caching on that share.
    const bucketBatch = bucket.model.batchStacksWithCaching
      ? batchSavings(line, bucket.model, afterBucketCaching)
      : bucketBase * line.batchEligiblePct * bucket.model.batchDiscount
    batch += bucketBatch
  }

  const afterBatch = modelCost - caching - batch

  // Lever 5: committed capacity, flat discount applied last.
  const committed = afterBatch * assumptions.committedCapacityDiscount
  const optimizedCost = afterBatch - committed
  const effectiveModelId = plan.buckets[plan.buckets.length - 1].model.id

  return {
    line,
    buckets: plan.buckets.map((bucket) => ({
      modelId: bucket.model.id,
      requestShare: bucket.share,
    })),
    effectiveModelId,
    modelLever: plan.modelLever,
    baselineCost,
    routingSavings: plan.routingSavings,
    downgradeSavings: plan.downgradeSavings,
    cachingSavings: caching,
    batchSavings: batch,
    committedSavings: committed,
    optimizedCost,
    reason: plan.reason,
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
      detail:
        "Move 100% of a line's requests to the cheapest qualifying model. Used when the routable share is 0% or at least 50%.",
    },
    {
      lever: 'routing',
      label: 'Smart routing',
      savings: routingTotal,
      detail:
        'Move only the routable share to the cheapest qualifying model and keep the rest on the current model. Used when the routable share is above 0% and below 50%.',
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
    modelLever: s.modelLever,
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
