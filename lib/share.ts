import {
  Assumptions,
  AssumptionsSchema,
  DEFAULT_ASSUMPTIONS,
  WorkloadLine,
  WorkloadSchema,
} from './schema'

export type ShareSearchParams = Record<string, string | string[] | undefined>

/**
 * Build a share URL from an explicit allowlist.
 * Lead-form fields (email, company, role, spend band, honeypot) are never read.
 * Line IDs are not needed to reproduce a report, so they are left out too.
 */
export function buildShareUrl(
  workload: WorkloadLine[],
  assumptions: Assumptions,
  origin = '',
): string {
  const safeWorkload = workload.map((line) => ({
    taskType: line.taskType,
    currentModelId: line.currentModelId,
    requestsPerMonth: line.requestsPerMonth,
    inputTokensPerRequest: line.inputTokensPerRequest,
    outputTokensPerRequest: line.outputTokensPerRequest,
    requiredQuality: line.requiredQuality,
    cacheablePrefixPct: line.cacheablePrefixPct,
    batchEligiblePct: line.batchEligiblePct,
    routablePct: line.routablePct,
  }))
  const safeAssumptions = {
    cacheHitRate: assumptions.cacheHitRate,
    routablePctDefault: assumptions.routablePctDefault,
    batchEligiblePctDefault: assumptions.batchEligiblePctDefault,
    committedCapacityDiscount: assumptions.committedCapacityDiscount,
  }
  const params = new URLSearchParams({
    workload: JSON.stringify(safeWorkload),
    assumptions: JSON.stringify(safeAssumptions),
  })
  return `${origin}/results?${params.toString()}`
}

function parseJson(value: string | string[] | undefined): unknown {
  if (typeof value !== 'string') return null
  try {
    return JSON.parse(value)
  } catch {
    return null
  }
}

export function parseReportParams(params: ShareSearchParams): {
  workload: WorkloadLine[]
  assumptions: Assumptions
} {
  const workload = WorkloadSchema.safeParse(parseJson(params.workload))
  const assumptions = AssumptionsSchema.safeParse(parseJson(params.assumptions))
  return {
    workload: workload.success ? workload.data : [],
    assumptions: assumptions.success ? assumptions.data : { ...DEFAULT_ASSUMPTIONS },
  }
}
