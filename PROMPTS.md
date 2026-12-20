# Prompts — Plain-English Intake

The LLM is used **only** to turn a plain-English description into structured
workload lines. Cost calculation, model selection, and savings are pure
deterministic TypeScript in `lib/cost-engine.ts`. The app works fully with AI
intake off.

## Model choice

- **Model:** `gpt-6-luna` (OpenAI), a small, fast, low-cost model. The ID and
  price are verified on the live OpenAI pricing page (checked 2026-12-18).
- **Why:** intake is a structured extraction task, not a reasoning task. A
  small model is enough, and it keeps the cost per intake near $0.0002.
  At $0.10 input / $0.50 output per MTok, a 2,000-character request plus a
  1,200-token output cap costs less than $0.001.
- **Settings:** `temperature: 0`, `max_tokens: 1200`,
  `response_format: { type: "json_object" }`, 10-second timeout.
- **Why JSON object mode:** the API guarantees syntactically valid JSON, and
  the prompt asks for `{ "lines": [...] }`. We still validate with Zod in
  code. JSON mode is not a substitute for schema validation.

## System prompt

```text
You are an LLM API workload intake engine.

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
- Do not invent a model that is not in the allowed list.
```

## User prompt

The user prompt is the raw text from the intake box, sent as-is after trimming
and length validation (1 to 2,000 characters). No hidden instructions are
added to the user message.

## Output schema (validated in code)

```ts
const AIParseLineSchema = z.object({
  taskType: z.enum(['chat', 'classification', 'summarization', 'code', 'rag', 'agentic']),
  currentModelId: z.string().min(1),
  requestsPerMonth: z.number().int().nonnegative(),
  inputTokensPerRequest: z.number().nonnegative(),
  outputTokensPerRequest: z.number().nonnegative(),
  requiredQuality: z.enum(['frontier', 'mid', 'cheap']),
  cacheablePrefixPct: z.number().min(0).max(1),
  batchEligiblePct: z.number().min(0).max(1),
  routablePct: z.number().min(0).max(1),
})

const AIParseResponseSchema = z.object({
  lines: z.array(AIParseLineSchema).min(1).max(10),
})
```

Unknown model IDs are replaced with `gpt-6.2-sol` after validation so the
engine never sees a model it cannot price.

## UI flow

1. User types a description and clicks **Extract with AI**.
2. The API returns validated lines.
3. The UI shows the extracted lines in an editable review panel. A badge says
   "Values inferred by AI — check them".
4. User edits any field and clicks **Add to workload**.
5. The lines are added to the manual form. No cost is calculated until the
   user submits the form.

## Failure handling

Every failure returns a JSON error with a `code`. The UI shows a non-blocking
message and the manual form stays usable.

| Failure | HTTP | Code | Behavior |
|---|---|---|---|
| `AI_INTAKE_ENABLED` is not `true` | 503 | `AI_INTAKE_DISABLED` | Manual form only |
| `OPENAI_API_KEY` missing | 503 | `MISSING_API_KEY` | Manual form only |
| Rate limit (5 requests / minute / IP) | 429 | `RATE_LIMITED` | Message asks user to wait or use manual form |
| Daily spend cap ($5/day) reached | 429 | `DAILY_CAP_REACHED` | Manual form only |
| Invalid request body | 400 | `INVALID_JSON` / `SCHEMA_MISMATCH` | Message |
| Provider error | 502 | `PROVIDER_ERROR` | Manual form only |
| Empty response | 502 | `EMPTY_RESPONSE` | Manual form only |
| Non-JSON text | 502 | `INVALID_AI_JSON` | Manual form only |
| JSON fails Zod schema | 502 | `AI_SCHEMA_MISMATCH` | Manual form only |
| Timeout (10s) | 504 | `TIMEOUT` | Manual form only |
| Other error | 500 | `UNKNOWN_ERROR` | Manual form only |

## Cost and abuse controls

- Maximum input: 2,000 characters.
- Maximum output: 1,200 tokens.
- Timeout: 10 seconds.
- Rate limit: 5 requests per minute per IP.
- Daily spend cap: $5 per day. The worst-case cost of each call is reserved
  before the request is sent, and a call is rejected if it would pass the
  cap, so a burst cannot overshoot it.
- The cap is in-memory per server instance. For a strict global cap, set a
  hard project budget in the OpenAI dashboard and back the limiter with a
  shared store (for example Upstash Redis). This is documented in
  `ARCHITECTURE.md`.

## What we tried that did not work

- **Asking for a bare JSON array.** The model sometimes wrapped it in markdown
  fences or added a sentence before the array. We switched to a JSON object
  `{ "lines": [...] }` with `response_format: { type: "json_object" }`, and we
  still strip fences defensively.
- **Letting the model return percentages as 0–100.** It returned `60` instead
  of `0.6` for "60% of input is a system prompt". The schema now rejects
  values above 1, and the prompt says to convert percentages to 0..1. A bad
  value falls back to the manual form instead of producing a wrong cost.
- **Letting the model invent model IDs.** It returned names like "GPT-4o"
  that were not in the catalog. The prompt now lists the allowed IDs, and
  `normalizeIntakeLines` maps unknown IDs to a safe default.
- **Asking the model to estimate token counts from a dollar budget.** It
  produced confident but arbitrary numbers. The prompt now tells it to
  estimate tokens and not add commentary; the review step lets the user fix
  the values before any cost is shown.
