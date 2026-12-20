import { AssumptionsSchema, DEFAULT_ASSUMPTIONS, WorkloadSchema } from './schema'
import type { Assumptions, WorkloadLine } from './schema'

export type ShareSearchParams = Record<string, string | string[] | undefined>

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
