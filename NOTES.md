# Meterline — Build Notes

## Assignment reconciliation (Dec 16, updated Dec 18)

Source: `Web Dev Assignment 2026 Credex (1).pdf`
Cross-checked against SPEC.md §5 and §11.

Required filenames confirmed identical to SPEC.md:
- app/page.tsx
- app/results/page.tsx
- app/api/parse/route.ts
- lib/cost-engine.ts
- lib/cost-engine.test.ts
- lib/models.ts
- lib/schema.ts
- lib/storage.ts
- docs/PROMPTS.md
- docs/MODEL_TIERS.md
- docs/PRICING_SOURCES.md
- README.md

Additional required root files from the assignment:
- ARCHITECTURE.md
- BUILD_LOG.md
- RETRO.md
- TESTS.md
- .github/workflows/ci.yml
- GTM.md
- UNIT_ECONOMICS.md
- CUSTOMER_CONVERSATIONS.md
- LANDING_COPY.md
- METRICS.md

No filename conflicts found.

## Decisions made on Dec 18

- **Catalog updated to current models (Dec 2026).** The assignment asks for
  models "as of your submission week" from at least six providers. The old
  catalog had GPT-4o / Claude Sonnet 4 and only five providers. New catalog:
  16 models across OpenAI, Anthropic, Google, Mistral, DeepSeek, and Groq
  (open-weight GPT-OSS). Every model ID and price was checked on a live
  provider page on 2026-12-18 and listed in `docs/PRICING_SOURCES.md`.
- **Section 1 verification (Dec 18).** All 16 models resolved to live provider
  pages. Three ID formats were wrong and are fixed:
  - Anthropic IDs use hyphens: `claude-fable-5-2`, `claude-sonnet-5-5`,
    `claude-haiku-5-5` (not dots).
  - Mistral IDs are versioned: `mistral-large-4-0`,
    `mistral-small-4-0-26-03`, `ministral-3-3b-25-12`.
  - Groq IDs are namespaced: `openai/gpt-oss-120b`, `openai/gpt-oss-20b`.
  - Mistral Small 4 and Ministral 3 3B have no cached input price on the live
    pricing page. Their cache-read price is set to the input price, so caching
    gives no saving for those two models.
  - Mistral's 10% cache rule is confirmed for Mistral Large 4 ($0.07).
  - DeepSeek has no batch API. The "no batch" test is correct.
  - Groq batch and caching do not stack. Added `batchStacksWithCaching` to the
    model schema and engine so Groq batch tokens get the 50% batch rate with
    no extra caching discount.
  - `gpt-6-luna` is a real model on the live OpenAI pricing page ($0.10 input
    / $0.50 output), so the AI intake route keeps it. The $5/day cost estimate
    uses those prices.
- **Batch double-counting fixed.** Batch discount now applies to the bucket
  cost left after caching, not the full bucket cost. Regression test added.
- **Section 2 rule: routing and downgrade are separate levers.** Each line
  picks one model lever, and both never fire on the same line.
  - **Downgrade** moves 100% of the line's requests to the cheapest qualifying
    model. It fires when `routablePct = 0` (routing cannot save anything) or
    when `routablePct >= 50%`.
  - **Routing** keeps `(1 - routablePct)` on the current model and moves only
    `routablePct` to the cheapest qualifying model. It fires when
    `0 < routablePct < 50%`.
  - Why: downgrade changes the model for every request. That is the right
    choice when no request can route, or when most requests can use the
    cheaper model. Partial routing is the right choice when most requests must
    stay on the current model. The 50% switch point is a simple, testable rule.
    The engine picks a target only when it meets `requiredQuality` and costs
    less than the current model. The per-line reason names the chosen lever,
    and the results page shows the split shares.
  - Routing costs each bucket on its own model. Caching and batch pricing also
    apply to each bucket, so the sum-of-levers invariant still holds.
- **Section 5 PII check (Dec 20).** Share URLs use `lib/share.ts`, which copies
  only allowed workload fields (task type, model, token counts, quality,
  percentages) and assumptions. It does not copy lead-form fields (email,
  company, role, spend band, honeypot) or line IDs. A test in
  `lib/schema.test.ts` adds fake lead data to the objects and checks that the
  encoded workload string has no email-like substring.
- **Section 6 review (Dec 20).** `CUSTOMER_CONVERSATIONS.md` is an honest
  status note with no quotes, names, or dates. The target profile now matches
  `GTM.md` (Series A/B SaaS, 15–80 engineers, $3,000–$30,000 monthly spend).
  `REVIEW_SUMMARY.md` no longer calls the file a template.
- **AI intake model:** `gpt-6-luna` (cheap/fast). Default
  `AI_INTAKE_ENABLED=false`.
- **Lead storage:** Supabase REST (service role key, server-side only).
  **Email:** Resend REST. Both need env vars; see `.env.example`.

## Review fixes (Dec 18)

- Simplified the engine: one model plan per line. Each line uses either
  downgrade or routing, never both. Removed the unused bucket-share math and
  dead exports.
- Fixed the honeypot schema. It rejected filled values before the route could
  drop them. The route now returns a fake success and stores nothing.
- Made the high-savings CTA and low-savings message mutually exclusive.
- Made the daily LLM cap strict: reject a call if `spent + estimate > $5`.
- Raised the lead `reportUrl` limit to 20,000 characters so large workloads
  can be saved.
- Removed duplicate percent and form-style helpers. Removed the dead
  "open a saved report" link.
- Added lead route tests and a daily cap test. Tests: 59 passing.

## Performance fix (Dec 20)

- Split client-readable constants (`DEFAULT_ASSUMPTIONS`, `MAX_INTAKE_CHARS`,
  task types, quality tiers, spend-band labels) into `lib/constants.ts`, so
  client components do not import Zod.
- Rewrote `lib/storage.ts` validation without Zod, with the same rules and
  tests. Moved `parseReportParams` to `lib/report-params.ts` and kept
  `lib/share.ts` builder-only.
- Loaded `WorkloadSchema` only when the form submits, using a dynamic import.
- Removed the unused Geist Mono font preload.
- Lighthouse mobile on the redeployed URL: Performance 81 -> 99, total blocking
  time 810 ms -> 150 ms.

## Section 7 checks (Dec 20)

- **Live URL:** `https://speedy-obsidian-l2tsvi1.tmp.now` — temporary Vercel
  deployment with `AI_INTAKE_ENABLED=false`, deployed after the performance
  fix on 2026-12-20. The home page returns 200, and `/api/parse` returns 503
  `AI_INTAKE_DISABLED`.
- **Demo video:** `public/demo/meterline-demo.mp4` — 2 minutes 58 seconds,
  1280x720 H.264 with narration and captions. Linked from `README.md`.
- **Lighthouse mobile:** Run on 2026-12-20 against the live URL with
  Lighthouse 13.9.1, mobile form factor, and headless Chromium 161.
  - Performance: **99**
  - Accessibility: **98**
  - Best practices: **100**
  - SEO: **100**
  - Metrics: FCP 1.1 s, LCP 1.1 s, TBT 150 ms, CLS 0, Speed Index 1.2 s.
  - First run (before the fix): Performance 81, TBT 810 ms, 78 KiB of unused
    JavaScript. Performance is now above the 85 target.

## Open items before submission

- Claim the temporary Vercel deployment, or set `VERCEL_TOKEN` and run a
  permanent deploy with env vars.
- Run `supabase/schema.sql` and verify a real lead insert + email.
- Conduct 3 real customer conversations and replace the honest status note
  in `CUSTOMER_CONVERSATIONS.md`.
- Confirm the final submission checks on Dec 21: required filenames, green
  CI on the latest commit, and the Google Form.
- Commit history spans 2 calendar days (Dec 18 and Dec 20), not 5. Do not
  backdate commits to change this.
