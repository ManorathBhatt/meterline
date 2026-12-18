import { Assumptions, DEFAULT_ASSUMPTIONS, WorkloadLine, WorkloadSchema, AssumptionsSchema } from './schema'

const WORKLOAD_KEY = 'meterline-workload'
const ASSUMPTIONS_KEY = 'meterline-assumptions'

function canUseStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'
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
    const parsed: unknown = JSON.parse(saved)
    const result = WorkloadSchema.safeParse(parsed)
    return result.success ? result.data : []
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
    const parsed: unknown = JSON.parse(saved)
    const result = AssumptionsSchema.safeParse(parsed)
    return result.success ? result.data : { ...DEFAULT_ASSUMPTIONS }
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
