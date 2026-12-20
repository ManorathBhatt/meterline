// Small in-memory rate limiter and daily LLM spend tracker.
// This is a best-effort guard for a single server instance. For a strict
// global limit across many serverless instances, back it with a shared store
// (for example Upstash Redis) and set a hard budget in the provider dashboard.

interface RateBucket {
  timestamps: number[]
}

interface LimitState {
  buckets: Map<string, RateBucket>
  dailySpendUsd: number
  dailySpendDay: string
}

const globalForLimits = globalThis as unknown as { __meterlineLimits?: LimitState }

function getState(): LimitState {
  if (!globalForLimits.__meterlineLimits) {
    globalForLimits.__meterlineLimits = {
      buckets: new Map(),
      dailySpendUsd: 0,
      dailySpendDay: new Date().toISOString().slice(0, 10),
    }
  }
  return globalForLimits.__meterlineLimits
}

export interface RateLimitResult {
  allowed: boolean
  retryAfterSec: number
}

export function checkRateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const state = getState()
  const now = Date.now()
  const bucket = state.buckets.get(key) ?? { timestamps: [] }
  const recent = bucket.timestamps.filter((t) => now - t < windowMs)
  if (recent.length === 0) state.buckets.delete(key)
  if (recent.length >= limit) {
    const oldest = recent[0]
    state.buckets.set(key, { timestamps: recent })
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000)),
    }
  }
  recent.push(now)
  state.buckets.set(key, { timestamps: recent })
  // Guard against unbounded growth on a warm instance.
  if (state.buckets.size > 10_000) state.buckets.clear()
  return { allowed: true, retryAfterSec: 0 }
}

export const DAILY_LLM_CAP_USD = 5

function today(): string {
  return new Date().toISOString().slice(0, 10)
}

export function getDailySpendUsd(): number {
  const state = getState()
  if (state.dailySpendDay !== today()) {
    state.dailySpendDay = today()
    state.dailySpendUsd = 0
  }
  return state.dailySpendUsd
}

export function addDailySpendUsd(amount: number): number {
  const state = getState()
  if (state.dailySpendDay !== today()) {
    state.dailySpendDay = today()
    state.dailySpendUsd = 0
  }
  state.dailySpendUsd += Math.max(0, amount)
  return state.dailySpendUsd
}

/** Test helper: reset all in-memory limits and spend. */
export function resetLimitState(): void {
  globalForLimits.__meterlineLimits = {
    buckets: new Map(),
    dailySpendUsd: 0,
    dailySpendDay: today(),
  }
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for')
  if (forwarded) return forwarded.split(',')[0].trim()
  const realIp = req.headers.get('x-real-ip')
  if (realIp) return realIp.trim()
  return 'unknown'
}
