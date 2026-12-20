# Build Log

> **Note:** Entries for Dec 19–21 are placeholders. Replace the hours and
> notes with what you actually do before you submit. Honest entries score
> higher than padded ones.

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

**Shipped today:** Placeholder — update after you work. Planned: deploy to
Vercel, add environment variables, smoke test the deployed URL with
`AI_INTAKE_ENABLED=false`, and capture screenshots.

**Learned:** Update after you work.

**Stuck on:** Update after you work.

**Tomorrow:** Update after you work.

## Day 5 — 2026-12-20

**Hours worked:** 0

**Shipped today:** Placeholder — update after you work. Planned: accessibility
pass, Lighthouse mobile check (Performance 85+, Accessibility 90+, Best
Practices 90+), fill in `CUSTOMER_CONVERSATIONS.md` with real notes, and
polish the README.

**Learned:** Update after you work.

**Stuck on:** Update after you work.

**Tomorrow:** Update after you work.

## Day 6 — 2026-12-21

**Hours worked:** 0

**Shipped today:** Placeholder — update after you work. Planned: final check
of required filenames, green CI on the latest commit, and submit the Google
Form before 11:59 PM IST.

**Learned:** Update after you work.

**Stuck on:** Update after you work.

**Tomorrow:** Submit.
