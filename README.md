# Meterline — LLM Cost Optimizer

Meterline is a free web app for engineers and founders who pay for LLM APIs.
Describe your workload and get a deterministic monthly cost breakdown, the
cheaper models that still meet your quality bar, and the savings from prompt
caching, batch pricing, routing, and committed capacity. It is built as a
lead-generation tool for Meterline, a fictional company that sells
committed-use API capacity.

**Live URL:** https://meterline-sable.vercel.app/ — permanent Vercel deployment with AI intake off.

Live URL verified on 2026-12-20.

## Screenshots and demo

![Workload form with example data](public/screenshots/form.png)

![Results page with headline numbers and lever chart](public/screenshots/results.png)

![Shareable Open Graph image](public/screenshots/og.png)

**Demo video:** [Watch the 2–3 minute demo](public/demo/meterline-demo.mp4) — narrated walkthrough of the form, report, levers, share link, and lead form (2:58, 8 MB).

## Quick start

```bash
npm install
npm run dev
```

Open http://localhost:3000.

```bash
npm run lint       # ESLint
npm run typecheck  # tsc --noEmit
npm test           # Vitest (63 tests)
npm run build      # production build
```

## Required documents

Paths from the project root, matching the assignment and `SPEC.md`.
The 14 submission documents are at the repo root:

- `app/page.tsx`
- `app/results/page.tsx`
- `app/api/parse/route.ts`
- `lib/cost-engine.ts`
- `lib/cost-engine.test.ts`
- `lib/models.ts`
- `lib/schema.ts`
- `lib/storage.ts`
- `README.md`
- `ARCHITECTURE.md`
- `DEVLOG.md`
- `BUILD_LOG.md`
- `RETRO.md`
- `TESTS.md`
- `PRICING_SOURCES.md`
- `MODEL_TIERS.md`
- `PROMPTS.md`
- `GTM.md`
- `UNIT_ECONOMICS.md`
- `CUSTOMER_CONVERSATIONS.md`
- `LANDING_COPY.md`
- `METRICS.md`
- `.github/workflows/ci.yml`

## Environment variables

Copy `.env.example` to `.env.local` and fill in what you need. The app works
fully with AI intake disabled.

| Variable | Required | Purpose |
|---|---|---|
| `AI_INTAKE_ENABLED` | No | Set to `true` to turn on plain-English intake. Default off. |
| `OPENAI_API_KEY` | Only for AI intake | Server-side key for `gpt-6-luna`. Never exposed to the client. |
| `SUPABASE_URL` | For lead capture | Supabase project URL. |
| `SUPABASE_SERVICE_ROLE_KEY` | For lead capture | Server-side key. Used only in `/api/leads`. |
| `RESEND_API_KEY` | For report emails | Resend API key. |
| `RESEND_FROM_EMAIL` | No | From address, for example `Meterline <reports@yourdomain.com>`. |
| `NEXT_PUBLIC_SITE_URL` | No | Public origin for metadata, for example `https://meterline-sable.vercel.app`. |

### Supabase setup

1. Create a Supabase project.
2. Run `supabase/schema.sql` in the SQL editor. It creates the `leads` table
   with row-level security enabled and no public policies.
3. Copy the project URL and service role key into the environment variables.

### Resend setup

1. Create a Resend account and verify a sending domain (or use the test
   sender for local checks).
2. Set `RESEND_API_KEY` and `RESEND_FROM_EMAIL`.

## Deploy

1. Push the repo to GitHub.
2. Import it in Vercel.
3. Add the environment variables above.
4. Deploy. Test the deployed URL with `AI_INTAKE_ENABLED=false` first.
5. Set a hard project budget in the OpenAI dashboard as a second line of
   defense for the $5/day cap.

## Decisions

1. **Deterministic engine, AI only for intake.** Cost math, model selection,
   and savings are pure TypeScript. The LLM only turns text into form fields.
   A failed or disabled AI call cannot change a report.
2. **Routing and downgrade are separate levers.** Each line picks one model
   lever. Downgrade moves 100% of requests to the cheapest qualifying model
   when the routable share is 0% or at least 50%. Routing moves only the
   routable share and keeps the rest on the current model when the routable
   share is above 0% and below 50%. The two levers never fire on the same
   line, so the chart does not double-count.
3. **Batch applies after caching.** Batch discount is calculated on the cost
   left after caching, not the full bucket cost. This prevents double-counting
   cached tokens.
4. **Share URL encodes workload and assumptions, not PII.** The report URL is
   reproducible without a database. `lib/share.ts` builds it from an explicit
   field allowlist. Line IDs and lead-form fields are left out. Email, company,
   role, and spend band are stored separately and never appear in the URL.
5. **In-memory rate limits and spend cap.** Simple and dependency-free for a
   single instance. The trade-off is that serverless instances do not share
   counters, so production should back this with Redis and a provider budget.

## Docs

- [ARCHITECTURE.md](ARCHITECTURE.md) — system diagram, data flow, cost bounds
- [DEVLOG.md](DEVLOG.md) — development log from git history
- [BUILD_LOG.md](BUILD_LOG.md) — daily log
- [RETRO.md](RETRO.md) — reflection
- [TESTS.md](TESTS.md) — test inventory
- [PRICING_SOURCES.md](PRICING_SOURCES.md) — every price and source
- [MODEL_TIERS.md](MODEL_TIERS.md) — quality tiers per task
- [PROMPTS.md](PROMPTS.md) — intake prompt and failure handling
- [GTM.md](GTM.md), [UNIT_ECONOMICS.md](UNIT_ECONOMICS.md),
  [CUSTOMER_CONVERSATIONS.md](CUSTOMER_CONVERSATIONS.md),
  [LANDING_COPY.md](LANDING_COPY.md), [METRICS.md](METRICS.md)

## Submission checklist

- [x] Live URL is permanent *.vercel.app: https://meterline-sable.vercel.app/
- [ ] CI green on latest commit
- [x] Required docs present at paths listed above
- [x] Tests pass locally
