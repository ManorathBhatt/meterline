import {
  Assumptions,
  AssumptionsSchema,
  DEFAULT_ASSUMPTIONS,
  WorkloadLine,
  WorkloadSchema,
} from './schema'

export type ShareSearchParams = Record<string, string | string[] | undefined>

export interface ParsedReport {
  workload: WorkloadLine[]
  assumptions: Assumptions
}

/**
 * Build share query params from an explicit allowlist.
 * Lead-form fields (email, company, role, spend band, honeypot) are never read.
 * Line IDs are not needed to reproduce a report, so they are left out too.
 */
export function buildShareParams(
  workload: WorkloadLine[],
  assumptions: Assumptions,
): URLSearchParams {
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

  const params = new URLSearchParams()
  params.set('workload', JSON.stringify(safeWorkload))
  params.set('assumptions', JSON.stringify(safeAssumptions))
  return params
}

export function buildShareUrl(
  workload: WorkloadLine[],
  assumptions: Assumptions,
  origin = '',
): string {
  const query = buildShareParams(workload, assumptions).toString()
  const path = `/results?${query}`
  return origin ? `${origin}${path}` : path
}

export function parseReportParams(params: ShareSearchParams): ParsedReport {
  const rawWorkload = typeof params.workload === 'string' ? params.workload : undefined
  const rawAssumptions = typeof params.assumptions === 'string' ? params.assumptions : undefined

  let workload: WorkloadLine[] = []
  if (rawWorkload) {
    try {
      const parsed: unknown = JSON.parse(rawWorkload)
      const result = WorkloadSchema.safeParse(parsed)
      if (result.success) workload = result.data
    } catch {
      workload = []
    }
  }

  let assumptions: Assumptions = { ...DEFAULT_ASSUMPTIONS }
  if (rawAssumptions) {
    try {
      const parsed: unknown = JSON.parse(rawAssumptions)
      const result = AssumptionsSchema.safeParse(parsed)
      if (result.success) assumptions = result.data
    } catch {
      assumptions = { ...DEFAULT_ASSUMPTIONS }
    }
  }

  return { workload, assumptions }
}
