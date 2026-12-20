# Development Log

This is a concise engineering log for Meterline. Daily hours, lessons, and
blockers are in `BUILD_LOG.md`. This file records the development sequence from
git history and the build notes. No dates or commits are invented.

**Git history note:** Commits in this repository are dated 2026-12-18 and
2026-12-20. `BUILD_LOG.md` records earlier work on 2026-12-16 and 2026-12-17,
but there are no commits dated on those two days. Commit dates were not
changed.

## 2026-12-16 to 2026-12-17 — initial build (recorded in BUILD_LOG)

- Scaffolded the Next.js 16, TypeScript, Tailwind, and Vitest project.
- Added Zod schemas for workload lines, assumptions, and AI output.
- Drafted the model catalog and the manual workload form.
- Built the first cost engine and tests for baseline, downgrade, routing,
  caching, batch, and committed capacity.
- Drafted `MODEL_TIERS.md` and `PRICING_SOURCES.md`.

## 2026-12-18 — first commits and catalog verification

- `dfa607a` Initial cloud project: app, cost engine, results page, API routes,
  tests, CI workflow, and required docs.
- `ebdeb67` Fixed batch double-counting (batch applies after caching), made
  routing and downgrade exclusive per line, and verified 16 models across six
  providers against live pricing pages. Fixed Anthropic, Mistral, and Groq
  model IDs. Modeled Groq's rule that batch and caching do not stack. Tests:
  61 passing.
- Recorded review fixes in `NOTES.md`: simpler engine, honeypot handling,
  mutually exclusive high/low savings messages, strict daily AI cap, larger
  lead report URL limit, and lead route tests.

## 2026-12-20 — verification, performance, and submission hardening

- `140c145` Separated routing from downgrade and added tests for the 50%
  switch point.
- `51c9180` Added the deployment URL to README.
- `5587594` Blocked lead-form PII from share URLs. Share URLs copy only
  allowlisted workload and assumption fields.
- `fc18af3`, `51e5376` Added and tightened the honest customer-conversation
  status note. It has no invented quotes or names.
- `b78e852` Simplified the share URL helper.
- `82c7fae` Added the demo video, live URL, and Lighthouse scores.
- `391b8d6` Moved Zod off the initial client load. Lighthouse mobile
  Performance went from 81 to 99 and total blocking time went from 810 ms to
  150 ms.
- `aa9b6c0` Documented the deployment claim step and permanent deployment
  issue.
- `0c1fcdf` Confirmed required docs were at the path the assignment expected.
- `07e5a85` Added `workflow_dispatch` to CI for manual re-runs.
- `37b58ee` Added the MIT LICENSE (2026, Manorath Bhatt).
- `0892ac7` Added the submission checklist to README.
- `032862c` Replaced the temporary deployment URL with the permanent Vercel
  URL `https://meterline-sable.vercel.app/`. Removed the claim link and expiry
  note.
- Final root-file packaging: copied `PRICING_SOURCES.md`, `MODEL_TIERS.md`,
  and `PROMPTS.md` from `docs/` to the repo root. Added this `DEVLOG.md`.
  Updated README paths and filled the final `BUILD_LOG.md` entry.

## Verification summary

- Live URL: `https://meterline-sable.vercel.app/` returns HTTP 200 on `/` and
  `/results`. `POST /api/parse` returns 503 `AI_INTAKE_DISABLED` because AI
  intake is off by default.
- CI: green on commit `765abaa` (run 50613960598). The final packaging commit
  starts a new CI run.
- Local checks on 2026-12-20: lint pass, typecheck pass, 63 tests pass, and
  production build pass.
- Required submission files: all 14 root documents are present. The original
  `docs/` copies remain for existing code comments and links.

## What was not done

- **Real customer conversations:** none yet. `CUSTOMER_CONVERSATIONS.md` is an
  honest status note with no quotes.
- **Live lead capture and report email:** code exists, but the live deployment
  has no Supabase or Resend credentials. A real insert and email were not
  tested.
- **Live AI intake:** off on the deployment because `AI_INTAKE_ENABLED=false`
  and no OpenAI key is set.
- **Commit history:** commits span 2 calendar days, not 5. Dates were not
  backdated.
- **Open-weight test evidence:** tiers come from public leaderboards and
  provider pages. No private evaluation suite was run.
