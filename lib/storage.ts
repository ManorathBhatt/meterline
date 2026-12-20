import { DEFAULT_ASSUMPTIONS, QUALITY_TIERS, TASK_TYPES } from './constants'
import type { Assumptions, WorkloadLine } from './schema'

// Keep these checks in sync with WorkloadLineSchema and AssumptionsSchema.
// Storage validation is hand-written so Zod stays out of the client bundle.

const WORKLOAD_KEY = 'meterline-workload'
const ASSUMPTIONS_KEY = 'meterline-assumptions'

function canUseStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function isPercent(value: unknown): value is number {
  return isFiniteNumber(value) && value >= 0 && value <= 1
}

function parseWorkload(value: unknown): WorkloadLine[] {
  if (!Array.isArray(value) || value.length < 1 || value.length > 20) return []
  const lines: WorkloadLine[] = []
  for (const item of value) {
    if (!item || typeof item !== 'object') return []
    const raw = item as Record<string, unknown>
    if (raw.id !== undefined && typeof raw.id !== 'string') return []
    if (typeof raw.taskType !== 'string' || !TASK_TYPES.includes(raw.taskType as WorkloadLine['taskType'])) {
      return []
    }
    if (typeof raw.currentModelId !== 'string' || raw.currentModelId.length === 0) return []
    if (!Number.isInteger(raw.requestsPerMonth) || (raw.requestsPerMonth as number) < 0) return []
    if (!isFiniteNumber(raw.inputTokensPerRequest) || raw.inputTokensPerRequest < 0) return []
    if (!isFiniteNumber(raw.outputTokensPerRequest) || raw.outputTokensPerRequest < 0) return []
    if (
      typeof raw.requiredQuality !== 'string' ||
      !QUALITY_TIERS.includes(raw.requiredQuality as WorkloadLine['requiredQuality'])
    ) {
      return []
    }
    if (
      !isPercent(raw.cacheablePrefixPct) ||
      !isPercent(raw.batchEligiblePct) ||
      !isPercent(raw.routablePct)
    ) {
      return []
    }
    const line: WorkloadLine = {
      taskType: raw.taskType as WorkloadLine['taskType'],
      currentModelId: raw.currentModelId,
      requestsPerMonth: raw.requestsPerMonth as number,
      inputTokensPerRequest: raw.inputTokensPerRequest,
      outputTokensPerRequest: raw.outputTokensPerRequest,
      requiredQuality: raw.requiredQuality as WorkloadLine['requiredQuality'],
      cacheablePrefixPct: raw.cacheablePrefixPct,
      batchEligiblePct: raw.batchEligiblePct,
      routablePct: raw.routablePct,
    }
    if (raw.id !== undefined) line.id = raw.id as string
    lines.push(line)
  }
  return lines
}

function parseAssumptions(value: unknown): Assumptions | null {
  if (!value || typeof value !== 'object') return null
  const raw = value as Record<string, unknown>
  if (
    !isPercent(raw.cacheHitRate) ||
    !isPercent(raw.routablePctDefault) ||
    !isPercent(raw.batchEligiblePctDefault) ||
    !isPercent(raw.committedCapacityDiscount)
  ) {
    return null
  }
  return {
    cacheHitRate: raw.cacheHitRate,
    routablePctDefault: raw.routablePctDefault,
    batchEligiblePctDefault: raw.batchEligiblePctDefault,
    committedCapacityDiscount: raw.committedCapacityDiscount,
  }
}

export function saveWorkload(workload: WorkloadLine[]): void {
  if (!canUseStorage()) return
  try {
    localStorage.setItem(WORKLOAD_KEY, JSON.stringify(workload))
  } catch {
    // Storage can be full or blocked (private mode). The form still works in memory.
  }
}

export function loadWorkload(): WorkloadLine[] {
  if (!canUseStorage()) return []
  try {
    const saved = localStorage.getItem(WORKLOAD_KEY)
    if (!saved) return []
    return parseWorkload(JSON.parse(saved))
  } catch {
    return []
  }
}

export function clearWorkload(): void {
  if (!canUseStorage()) return
  try {
    localStorage.removeItem(WORKLOAD_KEY)
  } catch {
    // Ignore blocked storage.
  }
}

export function saveAssumptions(assumptions: Assumptions): void {
  if (!canUseStorage()) return
  try {
    localStorage.setItem(ASSUMPTIONS_KEY, JSON.stringify(assumptions))
  } catch {
    // Ignore blocked storage.
  }
}

export function loadAssumptions(): Assumptions {
  if (!canUseStorage()) return { ...DEFAULT_ASSUMPTIONS }
  try {
    const saved = localStorage.getItem(ASSUMPTIONS_KEY)
    if (!saved) return { ...DEFAULT_ASSUMPTIONS }
    return parseAssumptions(JSON.parse(saved)) ?? { ...DEFAULT_ASSUMPTIONS }
  } catch {
    return { ...DEFAULT_ASSUMPTIONS }
  }
}

export function clearAssumptions(): void {
  if (!canUseStorage()) return
  try {
    localStorage.removeItem(ASSUMPTIONS_KEY)
  } catch {
    // Ignore blocked storage.
  }
}
