export function toPercent(fraction: number): number {
  return Math.round(fraction * 100)
}

export function fromPercent(value: string): number {
  const n = Number(value)
  if (!Number.isFinite(n)) return 0
  return Math.min(100, Math.max(0, n)) / 100
}
