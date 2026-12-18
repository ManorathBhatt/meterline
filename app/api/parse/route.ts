import { NextResponse } from 'next/server'
import { AIParseRequestSchema } from '@/lib/schema'
import { parseIntakeContent, normalizeIntakeLines } from '@/lib/intake'
import {
  checkRateLimit,
  getClientIp,
  getDailySpendUsd,
  addDailySpendUsd,
  DAILY_LLM_CAP_USD,
} from '@/lib/rate-limit'
import { getModelById } from '@/lib/models'

// Cheap/fast intake model. See docs/PROMPTS.md for the choice and rationale.
const MODEL_ID = 'gpt-6-luna'
const MAX_OUTPUT_TOKENS = 1200
const TIMEOUT_MS = 10_000
const RATE_LIMIT = 5
const RATE_WINDOW_MS = 60_000

const SYSTEM_PROMPT = `You are an LLM API workload intake engine.

Task: read a plain-English description of a user's LLM API usage and extract
one or more structured workload lines. Each line describes a single recurring
workload.

Return a JSON object with a "lines" array. Each line must match this schema:
{
  "taskType": "chat" | "classification" | "summarization" | "code" | "rag" | "agentic",
  "currentModelId": string,
  "requestsPerMonth": number,
  "inputTokensPerRequest": number,
  "outputTokensPerRequest": number,
  "requiredQuality": "frontier" | "mid" | "cheap",
  "cacheablePrefixPct": number,
  "batchEligiblePct": number,
  "routablePct": number
}

Allowed currentModelId values (use the closest match):
gpt-6.3-astra, gpt-6.2-sol, gpt-6-luna, claude-fable-5-2, claude-sonnet-5-5,
claude-haiku-5-5, gemini-4-carbon, gemini-4-hydrogen, gemini-3.5-flash-lite,
mistral-large-4-0, mistral-small-4-0-26-03, ministral-3-3b-25-12,
deepseek-v4-pro, deepseek-flash, openai/gpt-oss-120b, openai/gpt-oss-20b

Defaults when the user does not specify a value:
- taskType: "chat"
- currentModelId: "gpt-6.2-sol"
- requestsPerMonth: 1000
- inputTokensPerRequest: 1000
- outputTokensPerRequest: 500
- requiredQuality: "mid"
- cacheablePrefixPct: 0.5
- batchEligiblePct: 0.0
- routablePct: 0.3

Mapping rules:
- "must stay frontier" -> requiredQuality "frontier"
- "good enough is fine" -> requiredQuality "mid"
- "cheapest that works" -> requiredQuality "cheap"
- "nightly", "daily batch", "can wait" -> batchEligiblePct 0.8 to 1.0
- "long system prompt", "shared context", "same instructions" -> cacheablePrefixPct 0.5 to 0.9
- "simple questions", "easy requests", "most requests are simple" -> routablePct 0.3 to 0.7
- Convert percentages to 0..1 (for example 60% -> 0.6).
- If the user gives total tokens per month instead of per-request tokens, divide by requestsPerMonth.
- If the user gives a dollar budget instead of token counts, estimate tokens from the budget and say nothing extra.

RULES:
- Output ONLY valid JSON. No markdown fences, no prose.
- Return one line per distinct workload.
- All numbers are nonnegative. Percent fields are between 0 and 1.
- Do not invent a model that is not in the allowed list.`

function estimateIntakeCostUsd(inputChars: number): number {
  const model = getModelById(MODEL_ID)
  if (!model) return 0
  const inputTokens = Math.ceil(inputChars / 4) + 900
  return (
    (inputTokens * model.inputPricePerMTok + MAX_OUTPUT_TOKENS * model.outputPricePerMTok) /
    1e6
  )
}

function fail(status: number, error: string, code: string, headers?: HeadersInit) {
  return NextResponse.json({ error, code }, { status, headers })
}

export const runtime = 'nodejs'

export async function POST(req: Request): Promise<NextResponse> {
  if (process.env.AI_INTAKE_ENABLED !== 'true') {
    return fail(503, 'AI intake is turned off. Use the manual form.', 'AI_INTAKE_DISABLED')
  }

  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) {
    return fail(503, 'AI intake is not configured. Use the manual form.', 'MISSING_API_KEY')
  }

  const ip = getClientIp(req)
  const limit = checkRateLimit(`parse:${ip}`, RATE_LIMIT, RATE_WINDOW_MS)
  if (!limit.allowed) {
    return fail(
      429,
      'Too many AI intake requests. Wait a minute or use the manual form.',
      'RATE_LIMITED',
      { 'Retry-After': String(limit.retryAfterSec) },
    )
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return fail(400, 'Invalid JSON body.', 'INVALID_JSON')
  }

  const parsed = AIParseRequestSchema.safeParse(body)
  if (!parsed.success) {
    return fail(
      400,
      'Request body must be { text: string } with at most 2000 characters.',
      'SCHEMA_MISMATCH',
    )
  }

  // Reserve the worst-case cost before the call. Reject the call if it would
  // pass the cap, so the cap is strict and a burst cannot overshoot it.
  const estimatedCost = estimateIntakeCostUsd(parsed.data.text.length)
  if (getDailySpendUsd() + estimatedCost > DAILY_LLM_CAP_USD) {
    return fail(
      429,
      'The daily AI intake budget is used up. Use the manual form.',
      'DAILY_CAP_REACHED',
    )
  }
  addDailySpendUsd(estimatedCost)

  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS)

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: MODEL_ID,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: parsed.data.text },
        ],
        temperature: 0,
        max_tokens: MAX_OUTPUT_TOKENS,
        response_format: { type: 'json_object' },
      }),
      signal: controller.signal,
    })

    if (!response.ok) {
      return fail(502, `Provider error: ${response.statusText}`, 'PROVIDER_ERROR')
    }

    const data = (await response.json()) as {
      choices?: { message?: { content?: string } }[]
    }
    const rawContent = data.choices?.[0]?.message?.content
    if (typeof rawContent !== 'string' || rawContent.trim().length === 0) {
      return fail(502, 'The AI returned an empty response.', 'EMPTY_RESPONSE')
    }

    const parsedContent = parseIntakeContent(rawContent)
    if (!parsedContent.ok) {
      return fail(502, parsedContent.message, parsedContent.code)
    }

    return NextResponse.json({ lines: normalizeIntakeLines(parsedContent.lines) })
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return fail(504, 'AI intake timed out. Use the manual form.', 'TIMEOUT')
    }
    return fail(500, 'AI intake failed. Use the manual form.', 'UNKNOWN_ERROR')
  } finally {
    clearTimeout(timeoutId)
  }
}
