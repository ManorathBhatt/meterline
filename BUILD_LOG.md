# Build Log

Git history in this repository has commits only on 2026-12-18 and 2026-12-20.
The entries for 2026-12-16 and 2026-12-17 describe work recorded before the
first commit; no commits exist for those dates. No commit dates were changed.

## Day 1 — 2026-12-16

**Hours worked:** 3

**Shipped today:** Scaffolded the Next.js 16 + TypeScript + Tailwind + Vitest
project. Added Zod schemas for workload lines, assumptions, and AI output.
Drafted the model catalog and the manual workload form with add/remove lines
and localStorage persistence. Reconciled the required filenames from the
assignment PDF into `NOTES.md`.

**Learned:** Next.js 16 App Router and Zod 4 work well together. The
assignment's required filenames match `SPEC.md` §5, so no rename was needed.
The assignment asks for current models from six providers, which means the
catalog needs a real pricing pass, not a copy of older model lists.

**Stuck on:** Pricing verification. The assignment PDF has no prices, so every
price must come from an official provider page and be recorded in
`PRICING_SOURCES.md`.

**Tomorrow:** Build the cost engine and tests.

## Day 2 — 2026-12-17

**Hours worked:** 4

**Shipped today:** First version of `lib/cost-engine.ts` with baseline,
downgrade, routing, caching, batch, and committed capacity. Added unit tests
for the baseline, each lever, and the sum-of-levers invariant. Drafted
`MODEL_TIERS.md` and `PRICING_SOURCES.md`.

**Learned:** Lever order matters. Applying batch pricing to the full bucket
cost after caching double-counts the cached tokens. Routing and downgrade also
overlap: if downgrade moves the whole line to the cheapest qualifying model,
routing has nothing left to save.

**Stuck on:** The first engine passed the invariant test but still
over-counted batch savings. The invariant only checks that the levers sum to
the total, not that each lever is calculated on the right base.

**Tomorrow:** Fix the engine, update the catalog to current models, and build
the results page.

## Day 3 — 2026-12-18

**Hours worked:** 6

**Shipped today:** Fixed the batch double-counting bug (batch now applies to
the cost left after caching) and made model selection exclusive per line:
downgrade moves 100% of requests, while routing moves only the routable share.
Updated the catalog to 16
models across six providers (OpenAI, Anthropic, Google, Mistral, DeepSeek,
Groq open-weight) with prices checked on 2026-12-18. Rebuilt the results page:
headline numbers, lever chart, per-line breakdown with reasons, top three
model options per line, editable assumptions, honest low-savings message,
Meterline CTA above $1,000/month, shareable URL, and dynamic OG image. Added
the lead capture API (Supabase + Resend), AI intake review UI, rate limits,
and the $5/day LLM cap. Added CI workflow and the required docs. Review pass:
simplified the engine to one effective model per line, fixed the honeypot
schema, made the high/low savings messages exclusive, made the daily cap
strict, and added lead route tests. Then verified every model ID and price on
live provider pages, fixed the Anthropic, Mistral, and Groq IDs, modeled
Groq's non-stacking batch/caching rule, and added two engine tests. Tests: 61
passing.

**Learned:** The invariant test is necessary but not sufficient. A regression
test that checks the exact batch number after caching catches the bug the
invariant missed. Also, the assignment's "six providers" requirement means
the catalog must be updated to the submission week, not left on older models.

**Stuck on:** Deployment and real credentials. Supabase, Resend, and Vercel
need accounts and environment variables. The three customer conversations
must be real, so they are still a template.

**Tomorrow:** Deploy to Vercel, test with AI disabled in production, take
screenshots and record the demo video, and start the customer conversations.

## Day 4 — 2026-12-19

**Hours worked:** 0

**Shipped today:** No commits or file changes are recorded for 2026-12-19.
The deploy and GitHub work in the Dec 19 plan was done on 2026-12-20.

**Learned:** Git timestamps are the source of truth for this log. I will not
add hours for a day with no recorded work.

**Stuck on:** Nothing recorded for this day.

**Tomorrow:** Deploy to Vercel, smoke test with AI intake off, push to GitHub,
and complete sections 2 through 7.

## Day 5 — 2026-12-20

**Hours worked:** 2

**Shipped today:** Completed sections 2 through 7. Separated routing from
downgrade so each line uses one model lever (downgrade at 0% or 50%+ routable;
routing between 0% and 50%), with tests. Deployed to Vercel with AI intake off
and smoke-tested the live URL. Pushed the project-root history to GitHub and
confirmed CI green. Fixed share URLs so they copy only workload and assumption
fields, with a PII test. Wrote the honest customer-conversation status note
and aligned it with `GTM.md`. Recorded a 2:58 demo video with narration and captions, added it to README, and ran Lighthouse 13.9.1 mobile on the live
URL. First run: Performance 81, Accessibility 98, Best Practices 100, SEO 100.
Split constants from Zod schemas, made storage validation Zod-free, lazy-loaded
the submit schema, moved report parsing to a server-only module, and removed
the unused Geist Mono font. Redeployed and reran Lighthouse: Performance 99,
Accessibility 98, Best Practices 100, SEO 100.

**Learned:** Lighthouse performance started at 81, below the 85 target. Zod and
schema code in the first client bundle caused most of the unused JavaScript and
scripting cost. Moving it off the first load cut total blocking time from
810 ms to 150 ms and lifted Performance to 99. The demo video needed a second
recording because the first narration quoted stale report numbers.

**Stuck on:** A permanent Vercel deploy needs login or token. Supabase and
Resend still need live credentials for one real lead test. No real customer
conversations yet.

**Tomorrow:** Final checks on Dec 21: required filenames, green CI on the
latest commit, and submit the Google Form before 11:59 PM IST.

## Day 6 — 2026-12-21 (final verification done on 2026-12-20 UTC)

**Hours worked:** Not tracked separately for this final check.

**Shipped today:** Final hardening and verification, done on 2026-12-20 UTC
before the Dec 21 deadline:

- Permanent live URL: https://meterline-sable.vercel.app/. The home page and
  `/results` return HTTP 200 without login. `AI_INTAKE_ENABLED=false` by
  default, so `POST /api/parse` returns 503 `AI_INTAKE_DISABLED` and the manual
  form works.
- CI green on commit `765abaa` (GitHub Actions run 50613960598, conclusion
  success, 2026-12-20 10:34 UTC). This is the remote `main` commit before the
  final root-file packaging commit. The packaging commit starts a new CI run.
- Local checks on 2026-12-20: ESLint pass, TypeScript pass, 63 tests pass in
  6 files, and production build pass.
- All 14 required submission documents are present at the repo root: README,
  ARCHITECTURE, DEVLOG, BUILD_LOG, RETRO, TESTS, PRICING_SOURCES, MODEL_TIERS,
  PROMPTS, GTM, UNIT_ECONOMICS, CUSTOMER_CONVERSATIONS, LANDING_COPY, METRICS.
  `PRICING_SOURCES.md`, `MODEL_TIERS.md`, and `PROMPTS.md` were copied from
  `docs/` to the root. `DEVLOG.md` was added from git history and this log.
  README now points to the root paths.
- Added `workflow_dispatch` to CI, added the MIT LICENSE, added the README
  submission checklist, and replaced the temporary deployment URL with the
  permanent URL.

**Learned:** The evaluator reads the root paths first. Keeping required docs
only under `docs/` was a packaging risk even when the content existed.

**AI usage:** An AI coding assistant helped scaffold the project, draft docs,
and review the UI, as noted in `RETRO.md`. Pricing numbers were checked against
live provider pages, and the engine math was checked with tests and review. No
customer quotes, commit dates, or test results were generated by AI.

**Stuck on / blockers:** No real customer conversations yet;
`CUSTOMER_CONVERSATIONS.md` is an honest status note. Live lead capture and
report email need Supabase and Resend env vars and were not tested on the live
deployment. AI intake is off on the live deployment. Commit history spans 2
calendar days (2026-12-18 and 2026-12-20), not 5; commits were not backdated.

**Cut / not done:** Real customer interviews, a live lead-capture test with
production credentials, a production AI intake test, and a 5-day commit
history.

**Tomorrow:** Submit the Google Form before 11:59 PM IST on 2026-12-21.
