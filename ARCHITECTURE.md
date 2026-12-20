# Architecture

## System diagram

```mermaid
flowchart LR
  U[Visitor] --> F["/ — workload form (client)"]
  F -->|"optional plain-English text"| P["POST /api/parse"]
  P -->|"Zod-validated lines"| F
  F -->|"workload + assumptions in query params"| R["/results — server component"]
  R --> E["lib/cost-engine.ts — pure functions"]
  E --> M["lib/models.ts — catalog + tiers + prices"]
  R --> C["ResultsClient — editable assumptions, lead form"]
  R --> OG["/api/og — dynamic OG image"]
  C -->|"POST lead"| L["POST /api/leads"]
  L --> DB[("Supabase Postgres — leads")]
  L --> EM["Resend — report link email"]
```

## Data flow: plain-English input to final report

1. **Intake (optional).** The visitor types a description on `/`. The browser
   sends `{ text }` to `POST /api/parse`. The route checks the feature flag,
   API key, per-IP rate limit, input length, and daily spend cap. It calls
   `gpt-6-luna` with a JSON-object response format, parses the content, and
   validates it with `AIParseResponseSchema`. Unknown model IDs are replaced
   with a safe default.
2. **Review.** The UI shows the extracted lines in an editable panel marked
   "Values inferred by AI". The user edits and confirms. Nothing is added to
   the workload until the user clicks **Add to workload**.
3. **Manual form.** The form keeps workload lines and assumptions in React
   state and mirrors them to `localStorage` on every change. On submit, Zod
   validates the workload. The page navigates to
   `/results?workload=<json>&assumptions=<json>`.
4. **Deterministic report.** `/results` is a server component. It parses and
   validates the query params, runs `computeEngine(workload, assumptions)`,
   and passes the result to `ResultsClient`. The engine is pure: no fetch, no
   LLM, no I/O. The same input always gives the same output.
5. **Lever order.** Baseline -> one model lever per line (downgrade or
   routing) -> prompt caching per model bucket -> batch pricing on the cost
   left after caching -> committed capacity on the total left. Downgrade moves
   100% of a line's requests to the cheapest qualifying model when
   `routablePct` is 0% or at least 50%. Routing moves only `routablePct` and
   keeps the rest on the current model when `routablePct` is above 0% and
   below 50%. The two levers never both fire on the same line. The invariant
   `sum(lever savings) == baseline - optimized` is unit-tested.
6. **Share and lead capture.** The share URL encodes only the workload and
   assumptions. Email and company are never in the URL. The lead form posts
   to `POST /api/leads`, which rate-limits by IP, validates with Zod, checks a
   honeypot field, inserts into Supabase, and sends the report link with
   Resend.
7. **Open Graph.** `generateMetadata` on `/results` computes the savings on
   the server and points `og:image` and `twitter:image` at `/api/og` with the
   monthly, annual, and percentage figures. `/api/og` renders a 1200x630
   image with `next/og`.

## Why this stack

- **Next.js App Router + TypeScript.** One codebase for the form, the server
  route for AI intake, the lead API, and the dynamic OG image. Server
  components let `/results` compute metadata from the query params without a
  client round trip. TypeScript keeps the engine and schema honest.
- **Zod.** One schema is used for form validation, AI output validation, lead
  validation, and query-param validation. AI output cannot reach the engine
  without passing the same schema as manual input.
- **Tailwind CSS.** Fast, consistent UI without a component library. The app
  is small enough that a design system would add weight.
- **Vitest.** Fast unit tests for the pure engine, schema, storage, intake
  parsing, and API route fallbacks.
- **Supabase Postgres + Resend over REST.** No extra SDK dependencies. Both
  are called server-side only, so secrets never reach the client bundle.
- **Plain CSS bars instead of a chart library.** The lever chart is simple
  and accessible without adding a charting dependency.

## How LLM cost and latency are bounded

- **Model:** `gpt-6-luna`, a small model at $0.10 input / $0.50 output per
  MTok. Intake is extraction, not reasoning.
- **Input cap:** 2,000 characters.
- **Output cap:** 1,200 tokens.
- **Timeout:** 10 seconds with `AbortController`.
- **Rate limit:** 5 requests per minute per IP on `/api/parse`; 5 requests per
  10 minutes per IP on `/api/leads`.
- **Daily spend cap:** $5/day. The worst-case cost of each call is reserved
  before the request is sent, and a call is rejected if it would pass the
  cap. When the cap is hit, `/api/parse` returns 429 `DAILY_CAP_REACHED` and
  the UI falls back to the manual form.
- **No LLM in the cost path.** The engine never calls a model. A failed or
  disabled AI intake cannot change a report.
- **Provider budget:** set a hard project budget in the OpenAI dashboard as a
  second line of defense. The in-memory limiter is per server instance; a
  multi-instance deployment should back it with a shared store such as
  Upstash Redis.

## What I would change to handle 10,000 reports a day

- **Compute:** the engine is pure and cheap. Cache `computeEngine` results by
  a hash of the workload and assumptions, and render `/results` at the edge
  or with a CDN cache keyed by the query string.
- **OG images:** cache `/api/og` responses at the CDN with a long TTL. The
  image depends only on three numbers.
- **Rate limiting and spend cap:** move the in-memory limiter to Redis
  (Upstash) with atomic counters, and use a daily budget key per UTC day.
- **Lead writes:** Supabase can handle the write volume. Add a queue (for
  example Upstash QStash or a Postgres job table) for Resend emails so a slow
  email provider never blocks the form response. Add idempotency keys and
  retries.
- **AI intake:** put a queue in front of the provider call, cache common
  descriptions, and keep the hard daily cap. At 10,000 reports/day with 30%
  using AI, the cost is still small (about $3/day at $0.001 per call), but
  the cap and per-IP limits must be global.
- **Database:** add indexes on `leads.created_at` and `leads.email`, and
  archive old rows to cold storage.
- **Observability:** log report completion, AI fallback rate, lead conversion,
  and p95 latency. Alert when the daily cap is hit or the provider error rate
  rises.
