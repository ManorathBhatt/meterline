import type { Assumptions, SpendBand, TaskType, QualityTier } from './schema'

// Runtime values that client components need without importing Zod.

export const TASK_TYPES = [
  'chat',
  'classification',
  'summarization',
  'code',
  'rag',
  'agentic',
] as const

export const QUALITY_TIERS = ['frontier', 'mid', 'cheap'] as const

export const DEFAULT_ASSUMPTIONS: Assumptions = {
  cacheHitRate: 0.8,
  routablePctDefault: 0.3,
  batchEligiblePctDefault: 0.0,
  committedCapacityDiscount: 0.20,
}

export const MAX_INTAKE_CHARS = 2000

// Maximum number of workload lines in one report (matches WorkloadSchema).
export const MAX_WORKLOAD_LINES = 20

export const SPEND_BAND_LABELS: Record<SpendBand, string> = {
  under_100: 'Under $100 / month',
  '100_500': '$100 – $500 / month',
  '500_2000': '$500 – $2,000 / month',
  '2000_10000': '$2,000 – $10,000 / month',
  over_10000: 'Over $10,000 / month',
}

export type { Assumptions, QualityTier, SpendBand, TaskType }
