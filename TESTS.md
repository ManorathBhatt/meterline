# Tests

Run all tests:

```bash
npm test
```

Run one file:

```bash
npx vitest run lib/cost-engine.test.ts
```

63 tests across 6 files. All tests run in CI on every push to `main`.

## `lib/cost-engine.test.ts` — 23 tests

Covers the pure cost engine:

- Exact baseline cost for a single line.
- Zero baseline for an unknown model.
- Downgrade at `routablePct = 0` moves all requests to the cheapest
  qualifying model.
- Routing keeps the non-routable share on the current model and sends only
  `routablePct` to the cheapest qualifying model.
- Routing and downgrade produce different numbers on the same input.
- Only one model lever fires per line across routable shares (0%, 10%, 49%,
  50%, 80%, 100%).
- Routing and downgrade savings are 0 when no cheaper qualifying model exists.
- Downgrade does not happen when no cheaper model meets `requiredQuality`.
- Caching reduces cost by the expected amount.
- Caching savings are 0 when `cacheablePrefixPct = 0` or `cacheHitRate = 0`.
- Caching savings are 0 when the provider lists no cached input price
  (Mistral Small 4).
- Batch savings are 0 when `batchEligiblePct = 0`.
- Batch applies the discount to the batch-eligible share only.
- **Batch applies to the cost left after caching (regression test for the
  double-counting bug).**
- Batch savings are 0 for a provider with no batch discount (DeepSeek).
- Batch and caching do not stack for Groq: caching applies only to the
  non-batch share, and batch applies to the full batch share.
- Committed capacity applies a flat discount last.
- **Stacked levers satisfy the invariant: sum of lever savings equals
  baseline minus optimized (within 1e-6).**
- Invariant holds across multiple lines with different configs.
- Two lines on the same model are not double-counted.
- Zero tokens and zero requests do not produce NaN or negative savings.
- Optimized cost is never negative.

## `lib/schema.test.ts` — 16 tests

Covers Zod validation:

- Accepts a valid workload line.
- Rejects an invalid task type.
- Rejects negative requests.
- Rejects percentages above 1.
- Default assumptions are valid.
- Accepts valid AI output.
- Rejects malformed AI output: bare array, bad task type, percentage as 50
  instead of 0.5, empty lines array, missing required field.
- Rejects intake text longer than 2,000 characters.
- Lead schema accepts a valid lead, rejects an invalid email, and accepts a
  filled honeypot field so the route can drop it.
- Share URL encodes only allowed workload fields and assumptions. The encoded
  workload string has no email-like substring and no lead-form fields.

## `lib/intake.test.ts` — 7 tests

Covers AI output parsing and normalization:

- Parses valid JSON output.
- Strips markdown code fences before parsing.
- Returns `INVALID_AI_JSON` for non-JSON text.
- Returns `AI_SCHEMA_MISMATCH` for JSON that fails the schema.
- Replaces unknown model IDs with the safe default.
- Keeps known model IDs unchanged.
- Adds unique IDs when converting to workload lines.

## `lib/storage.test.ts` — 5 tests

Covers localStorage persistence:

- Round-trips workload lines.
- Clears workload.
- Returns `[]` for corrupt saved workload.
- Returns `[]` for saved workload that fails schema validation.
- Round-trips assumptions and falls back to defaults.

## `app/api/parse/route.test.ts` — 7 tests

Covers the AI intake route and fallback behavior:

- Returns `AI_INTAKE_DISABLED` when the flag is off (manual form fallback).
- Returns `MISSING_API_KEY` when the key is missing.
- Rejects an empty or oversized text body.
- Returns validated lines on a good provider response.
- Returns `AI_SCHEMA_MISMATCH` when provider JSON fails the schema.
- Returns `DAILY_CAP_REACHED` when the daily cap would be passed.
- Rate limits repeated requests from the same IP.

## `app/api/leads/route.test.ts` — 5 tests

Covers the lead capture route:

- Rejects an invalid email.
- Drops a filled honeypot without storing or sending.
- Returns `STORAGE_NOT_CONFIGURED` when Supabase env is missing.
- Stores the lead and sends the report email when configured.
- Rate limits repeated requests from the same IP.

## What is not covered by automated tests

- Browser end-to-end flows (form submit, localStorage reload, copy link).
  These are checked manually on the deployed URL.
- Live Supabase and Resend calls. These need real credentials and are checked
  manually after deploy.
- Lighthouse scores. These are checked on the deployed URL.
