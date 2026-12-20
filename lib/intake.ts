import { AIParseResponseSchema } from './schema'
import type { AIParseLine, WorkloadLine } from './schema'
import { MODELS } from './models'

export const DEFAULT_INTAKE_MODEL_ID = 'gpt-6.2-sol'

export type IntakeParseResult =
  | { ok: true; lines: AIParseLine[] }
  | { ok: false; code: 'INVALID_AI_JSON' | 'AI_SCHEMA_MISMATCH'; message: string }

/**
 * Parse and validate raw model output. Models sometimes wrap JSON in markdown
 * fences, so strip those before parsing. Everything else is strict: the result
 * must match the Zod schema or the caller falls back to the manual form.
 */
export function parseIntakeContent(raw: string): IntakeParseResult {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim()

  let parsed: unknown
  try {
    parsed = JSON.parse(cleaned)
  } catch {
    return { ok: false, code: 'INVALID_AI_JSON', message: 'The AI returned text that is not valid JSON.' }
  }

  const result = AIParseResponseSchema.safeParse(parsed)
  if (!result.success) {
    return {
      ok: false,
      code: 'AI_SCHEMA_MISMATCH',
      message: 'The AI output did not match the workload schema.',
    }
  }
  return { ok: true, lines: result.data.lines }
}

/**
 * Replace unknown model ids with a safe catalog default so the engine never
 * sees a model it cannot price. Known ids are kept as-is.
 */
export function normalizeIntakeLines(lines: AIParseLine[]): AIParseLine[] {
  const known = new Set(MODELS.map((m) => m.id))
  return lines.map((line) => ({
    ...line,
    currentModelId: known.has(line.currentModelId)
      ? line.currentModelId
      : DEFAULT_INTAKE_MODEL_ID,
  }))
}

export function intakeLinesToWorkload(lines: AIParseLine[], idPrefix = 'ai'): WorkloadLine[] {
  return lines.map((line, index) => ({
    ...line,
    id: `${idPrefix}-${Date.now()}-${index}`,
  }))
}
