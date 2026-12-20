# Meterline — Review Summary for DeepSeek

This file summarizes all changes made to the Meterline project so a reviewer
can check the work quickly. It covers the project state, bugs fixed, files
changed or added, tests, checks, and open items.

Date: 2026-12-18
Project: Meterline LLM Cost Optimizer (Next.js 16 + TypeScript + Zod + Tailwind + Vitest)

---

## 1. Project status

The project started as a partial snapshot with a cost engine, a manual form,
a basic results page, and draft docs. It now has:

- A pure deterministic cost engine with tests for every lever and the
  sum-of-levers invariant.
- A current model catalog: 16 models across 6 providers (OpenAI, Anthropic,
  Google, Mistral, DeepSeek, Groq open-weight), with prices checked on
  2026-12-18.
- A manual workload form with localStorage persistence and editable
  assumptions.
- Optional plain-English AI intake with a review-before-add UI, Zod
  validation, rate limits, timeout, and a strict $5/day spend cap.
- A results page with headline numbers, lever chart, per-line breakdown,
  top 3 model options per line, editable assumptions, honest low-savings
  message, Meterline CTA above $1,000/month, shareable URL, and dynamic OG
  image.
- Lead capture API with Supabase storage, Resend email, Zod validation,
  honeypot, and rate limit.
- CI workflow, `.env.example`, Supabase SQL schema, screenshots, and all
  required assignment docs.

Last checks run on 2026-12-20:

- `npm run lint` — pass
- `npm run typecheck` — pass
- `npm test` — 63 tests passed across 6 files
- `npm run build` — pass

---

## 2. Commit status

No commits were made in this workspace. The workspace git repo has only one
commit (`dfa607a Initial cloud project`), and the whole `meterline/` folder is
untracked. The uploaded ZIP snapshot did not include a `.git` folder, so the
original local commit history is not available here.

Suggested commit plan for the local repo (if not already committed):

1. `fix: apply batch discount after caching and split routing/downgrade credit`
2. `feat: update model catalog to 16 current models across six providers`
3. `feat: rebuild results page with assumptions, top options, share URL, and OG image`
4. `feat: add AI intake review flow with rate limits and daily spend cap`
5. `feat: add lead capture API with Supabase storage and Resend email`
6. `test: add engine regression, intake, parse route, and lead route tests`
7. `docs: add required assignment docs, CI workflow, and screenshots`
8. `refactor: simplify engine to one effective model per line and remove dead code`

---

## 3. Bugs found and fixed

1. **Batch double-counting after caching.** The old engine applied the batch
   discount to the full bucket cost after caching. Batch now applies to the
   cost left after caching. Regression test added.
2. **Routing never saved anything.** Downgrade already moved the whole line to
   the cheapest qualifying model, so routing had nothing left to save. Each
   line now picks one model lever. Downgrade moves 100% of requests when
   `routablePct` is 0% or at least 50%. Routing moves only `routablePct` and
   keeps the rest on the current model when `routablePct` is between 0% and
   50%. The levers never both fire.
3. **Honeypot was dead code.** The lead schema rejected a filled `website`
   field before the route could drop it. The schema now accepts it, and the
   route returns a fake success without storing or sending.
4. **High and low savings messages could both show.** A report with $1,000+
   savings but under 5% savings showed the Meterline CTA and the "already
   efficient" message together. They are now mutually exclusive.
5. **Daily LLM cap could overshoot.** The old check allowed a call when spend
   was just under $5. The route now rejects a call if
   `spent + estimated cost > $5`.
6. **Lead report URL limit was too small.** A 20-line workload can make a
   share URL longer than 4,000 characters. Raised the limit to 20,000.
7. **Duplicate line IDs.** Two lines added in the same millisecond could share
   an ID. IDs now include a random suffix.
8. **OG image route failed.** Satori requires a `display: flex` on a div with
   multiple children. Fixed the annual savings line. `/api/og` now returns a
   1200x630 PNG.
9. **Dependency conflict.** `@types/react` was 18 while `@types/react-dom` was
   19, so `npm ci` failed. Updated `@types/react` to `^19.3.0` and refreshed
   the lockfile.
10. **Next dev blocked preview host.** Added `allowedDevOrigins` from
    `NEXT_DEV_ORIGIN` in `next.config.ts` so the preview host can load dev
    assets. Also disabled the dev indicator for clean screenshots.

---

## 4. Changes by area

### 4.1 Cost engine (`lib/cost-engine.ts`)

- Rewrote the engine to be simpler: one effective model per line.
- Lever order: baseline -> one model lever per line (downgrade or routing)
  -> prompt caching per model bucket -> batch pricing on the cost left after
  caching -> committed capacity on the total left.
- Removed unused `targetModelId`, `afterModelSelection` output field, and dead
  helpers.
- Keeps the invariant: `sum(lever savings) == baseline - optimized` within
  1e-6.
- Handles unknown models, zero tokens, zero requests, and multiple lines.

### 4.2 Model catalog (`lib/models.ts`)

- Replaced the old 10-model catalog with 16 current models:
  - OpenAI: gpt-6.3-astra, gpt-6.2-sol, gpt-6-luna
  - Anthropic: claude-fable-5-2, claude-sonnet-5-5, claude-haiku-5-5
  - Google: gemini-4-carbon, gemini-4-hydrogen, gemini-3.5-flash-lite
  - Mistral: mistral-large-4-0, mistral-small-4-0-26-03, ministral-3-3b-25-12
  - DeepSeek: deepseek-v4-pro, deepseek-flash
  - Groq open-weight: openai/gpt-oss-120b, openai/gpt-oss-20b
- `getCheapestQualifyingModel` picks the cheapest model for the line's actual
  input/output token mix, not the lowest sticker price.
- `getModelOptionsForLine` returns the top 3 qualifying options with a
  trade-off sentence.
- Removed unused `getCheapestAtOrAboveTier` and `getModelTier`.

### 4.3 Schema (`lib/schema.ts`)

- Added `WorkloadSchema` (1 to 20 lines), `MAX_INTAKE_CHARS = 2000`,
  `AIParseResponseSchema` (object with `lines` array), `SpendBandSchema`,
  `SPEND_BAND_LABELS`, and `LeadSchema`.
- `LeadSchema.reportUrl` max is 20,000 characters.
- `LeadSchema.website` allows up to 200 characters so the route can drop
  honeypot values.
- Removed unused `NewWorkloadLineSchema`, `NewWorkloadLine`, `Workload`, and
  `AIParseResponse` type exports.

### 4.4 Storage (`lib/storage.ts`)

- `loadWorkload` and `loadAssumptions` validate saved JSON with Zod and fall
  back safely on corrupt data.
- Added `saveAssumptions`, `loadAssumptions`, `clearAssumptions`.
- All localStorage calls are wrapped in try/catch.

### 4.5 Intake parsing (`lib/intake.ts`)

- `parseIntakeContent` strips markdown fences, parses JSON, and validates with
  `AIParseResponseSchema`.
- `normalizeIntakeLines` replaces unknown model IDs with `gpt-6.2-sol`.
- `intakeLinesToWorkload` adds unique IDs.
- Removed unused `isKnownModelId`.

### 4.6 Rate limit and spend cap (`lib/rate-limit.ts`)

- In-memory sliding-window rate limiter per key.
- Daily LLM spend tracker with `DAILY_LLM_CAP_USD = 5`.
- `resetLimitState` test helper.
- Removed unused `remaining` field and `isDailyCapReached`.

### 4.7 API routes

- `app/api/parse/route.ts`
  - Checks `AI_INTAKE_ENABLED`, `OPENAI_API_KEY`, per-IP rate limit
    (5/min), body schema, and strict daily cap.
  - Calls `gpt-6-luna` with JSON object mode, temperature 0, max 1200 tokens,
    10s timeout.
  - Validates output with Zod and normalizes unknown model IDs.
  - Returns error codes for disabled, missing key, rate limit, daily cap,
    invalid JSON, schema mismatch, provider error, empty response, invalid AI
    JSON, AI schema mismatch, timeout, and unknown error.
  - Removed `__test` export.
- `app/api/leads/route.ts` (new)
  - Rate limit 5 per 10 minutes per IP.
  - Validates with `LeadSchema`.
  - Drops filled honeypot values with a fake success.
  - Inserts into Supabase REST (`leads` table) with the service role key.
  - Sends the report link with Resend if `RESEND_API_KEY` is set.
  - Returns clear errors when storage is not configured or fails.
- `app/api/og/route.tsx` (new)
  - Dynamic 1200x630 Open Graph image with monthly savings, annual savings,
    and savings percentage.

### 4.8 UI

- `app/page.tsx`
  - Loads saved workload and assumptions from localStorage after mount.
  - Saves changes to localStorage.
  - Manual form with add/remove line, example workload, and editable
    assumptions.
  - AI intake textarea, loading state, error message, and review panel with
    editable extracted lines marked "Values inferred by AI".
  - Validates with `WorkloadSchema` and navigates to `/results` with workload
    and assumptions in query params.
  - Removed the dead "Or open a saved report" link.
  - Uses `makeId` with a random suffix for line IDs.
- `components/LineFields.tsx` (new)
  - Shared form fields for manual lines and AI review lines.
  - Percent inputs show 0–100 and convert to 0..1.
- `components/formStyles.ts` (new)
  - Shared input and label classes.
- `lib/percent.ts` (new)
  - Shared `toPercent` and `fromPercent` helpers.
- `app/results/page.tsx`
  - Server component. Parses and validates query params, computes the engine,
    and passes data to `ResultsClient`.
  - `generateMetadata` builds title, description, Open Graph, and Twitter card
    tags with a dynamic `/api/og` image URL.
- `app/results/ResultsClient.tsx` (new)
  - Headline cards: current monthly spend, optimized monthly spend, monthly
    savings, annual savings, savings percentage.
  - High-savings Meterline CTA at $1,000+/month.
  - Honest low-savings message under $50/month or under 5%, with a price-drop
    signup link. Mutually exclusive with the high-savings CTA.
  - Lever contribution CSS bars.
  - Per-line breakdown with current model, recommended model, costs, savings,
    and a one-sentence reason.
  - Top 3 model options per line with tier, prices, estimated monthly cost,
    and trade-off. Shows a message if no model qualifies.
  - Editable cache hit rate and committed capacity discount; shows default
    routable and batch shares for new lines.
  - Copy shareable link button.
  - Lead form with email, optional company, role, spend band, and hidden
    honeypot.
- `app/layout.tsx`
  - Updated metadata, Open Graph, Twitter card, and `metadataBase`.
  - Fixed `LayoutProps` type error.
- `app/globals.css`
  - Simplified light theme, font, and focus-visible styles.
- `next.config.ts`
  - Removed experimental `cacheComponents` and `partialPrefetching`.
  - Added `allowedDevOrigins` from `NEXT_DEV_ORIGIN`.
  - Added `devIndicators: false`.
  - Kept the Tailwind Turbopack CSS rule.

### 4.9 Tests

- `lib/cost-engine.test.ts` — 23 tests. Baseline, exclusive routing or
  downgrade per line, zero cases, batch-after-caching regression, DeepSeek
  no-batch case, Groq batch/caching non-stacking, Mistral Small 4 no-cache
  case, committed capacity, invariant, multiple lines, same model twice, zero
  tokens/requests, no negative optimized cost.
- `lib/schema.test.ts` — 16 tests. Workload validation, assumptions, AI output
  validation (bare array, bad task type, percentage as 50, empty lines,
  missing field), intake length, lead schema (valid, invalid email, filled
  honeypot accepted for the route to drop), share URL PII allowlist and
  email-like substring check.
- `lib/intake.test.ts` — 7 tests. Valid JSON, markdown fences, invalid JSON,
  schema mismatch, unknown model replacement, known model kept, unique IDs.
- `lib/storage.test.ts` — 5 tests. Round-trip, clear, corrupt JSON, schema
  failure, assumptions fallback.
- `app/api/parse/route.test.ts` — 7 tests. Disabled flag, missing key, bad
  body, good provider response, schema mismatch, daily cap, rate limit.
- `app/api/leads/route.test.ts` — 5 tests. Invalid email, honeypot drop,
  missing storage env, store + send email, rate limit.

### 4.10 Docs and config

- `README.md` — project summary, screenshots, demo video link, quick start,
  env vars, deploy steps, 5 decisions, docs links. Live URL points to a
  temporary Vercel deployment.
- `ARCHITECTURE.md` — Mermaid diagram, data flow, stack choice, LLM cost and
  latency bounds, 10k reports/day plan.
- `BUILD_LOG.md` — Dec 16–20 entries with real work; Dec 21 is marked as
  planned because it was written on Dec 20.
- `RETRO.md` — five answers and self-ratings.
- `TESTS.md` — test inventory, 63 tests across 6 files.
- `docs/PRICING_SOURCES.md` — every price with source URL and checked date
  2026-12-18.
- `docs/MODEL_TIERS.md` — tier tables per task type with sources and judgment
  notes.
- `docs/PROMPTS.md` — full system prompt, output schema, model choice,
  failure table, cost controls, what did not work.
- `GTM.md`, `UNIT_ECONOMICS.md`, `LANDING_COPY.md`, `METRICS.md` — completed.
- `CUSTOMER_CONVERSATIONS.md` — honest status note with no quotes or invented
  names. Replace it with 3 real conversations before submission.
- `NOTES.md` — reconciliation, decisions, review fixes, open items.
- `.github/workflows/ci.yml` — lint, typecheck, test on push/PR to main.
- `.env.example` — all env vars.
- `supabase/schema.sql` — `leads` table with RLS enabled and no public
  policies.
- `public/screenshots/form.png`, `results.png`, `og.png` — refreshed
  screenshots.
- `public/demo/meterline-demo.mp4` — 2:58 narrated demo video with captions.
- `package.json` — added `typecheck` script; updated `@types/react` to
  `^19.3.0`.
- `vitest.config.mts` — added `@` alias to project root.
- `REVIEW_SUMMARY.md` — this file.

---

## 4.11 Section 1 verification (Dec 18)

All 16 model IDs and prices were checked on live provider pages on 2026-12-18.
Every model resolved. Three ID formats were corrected:

- Anthropic IDs use hyphens: `claude-fable-5-2`, `claude-sonnet-5-5`,
  `claude-haiku-5-5`.
- Mistral IDs are versioned: `mistral-large-4-0`,
  `mistral-small-4-0-26-03`, `ministral-3-3b-25-12`.
- Groq IDs are namespaced: `openai/gpt-oss-120b`, `openai/gpt-oss-20b`.

Other corrections:

- Mistral Small 4 and Ministral 3 3B have no cached input price on the live
  pricing page. Cache read is set to the input price, so caching gives no
  saving for those models.
- Mistral's 10% cache rule is confirmed for Mistral Large 4 ($0.07).
- DeepSeek has no batch API. The no-batch test is correct.
- Groq batch and caching do not stack. Added `batchStacksWithCaching` to the
  model schema and engine.
- `gpt-6-luna` is real on the live OpenAI pricing page ($0.10 input / $0.50
  output), so the AI intake route keeps it.

---

## 5. What is not done yet

1. **Permanent Vercel deploy** needs a Vercel login or token. A temporary
   deployment is live with AI intake off.
2. **Demo video** is recorded (2:58) and linked from README.
3. **Supabase and Resend** need real accounts, keys, and one live lead test.
4. **`CUSTOMER_CONVERSATIONS.md`** has an honest status note and needs 3 real
   conversations. Do not invent them.
5. **`BUILD_LOG.md`** Dec 16–20 entries are filled; Dec 21 is marked as
   planned.
6. **Git commits and push** are done through section 7. CI runs on every
   push to `main`.
7. **Lighthouse mobile** scores are recorded in `NOTES.md`: Performance 99,
   Accessibility 98, Best Practices 100, SEO 100, after moving Zod off the
   first client load. Performance is above the 85 target.

---

## 6. Questions for DeepSeek to review

1. Is the exclusive routing/downgrade rule clear and defensible? Each line
   picks one lever. Downgrade moves 100% of requests when `routablePct` is 0%
   or at least 50%; routing moves only `routablePct` when `routablePct` is
   between 0% and 50%. Does this avoid double-counting and match the
   assignment wording?
2. Is the batch-after-caching formula correct? Batch applies to
   `(effectiveCost - cachingSavings) * batchEligiblePct * batchDiscount`.
3. Are the model tier placements in `docs/MODEL_TIERS.md` reasonable and
   consistent with `lib/models.ts`?
4. Are the prices in `docs/PRICING_SOURCES.md` consistent with `lib/models.ts`
   and the stated assumptions (DeepSeek peak prices, Mistral 10% cache rule,
   Groq open-weight models)?
5. Is the AI intake fallback complete? Check all error codes, the review step,
   the strict $5/day cap, and the rate limits.
6. Is the lead capture flow safe? Check the honeypot, rate limit, Supabase
   service role usage, Resend HTML escaping, and PII not appearing in the
   share URL.
7. Are there any remaining bugs or unnecessary cases in the engine or UI?
8. Do the docs match the code after the review pass?
