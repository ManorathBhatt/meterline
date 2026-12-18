# Landing Copy

## Hero

**Headline (7 words):** Cut your LLM bill without losing quality.

**Subheadline (22 words):** See what your AI workload should cost, which
cheaper models meet your quality bar, and how much you can save each month.

**Primary CTA:** Calculate my savings — free

**Secondary CTA:** See an example report

## Social proof block (mocked — label as mocked)

> **Mocked example — replace with real quotes before launch.**
>
> "We found $2,400 a month in savings in under two minutes. The per-line
> breakdown made it easy to defend the change to finance." — Mocked quote,
> Head of Engineering, B2B SaaS
>
> "The routing split was the lever we had never modelled. The report showed
> us exactly which requests could go to a smaller model." — Mocked quote,
> AI Lead, fintech startup
>
> Trusted by 120 engineering teams (mocked number).

## FAQ

**1. Is my data stored?**

Your workload and assumptions are encoded in the report URL. We do not store
them on our servers. If you enter your email to save a report, we store your
email, optional company, role, and spend band in our database so we can send
you the report link. Your email and company name are never included in the
public report URL.

**2. How accurate is this?**

The cost math uses published list prices from official provider pricing pages,
checked on 2026-12-18 and listed in `docs/PRICING_SOURCES.md`. The result is
an estimate: it does not include long-context surcharges, cache write costs,
taxes, or enterprise discounts. Quality tiers are a product judgment based on
public leaderboards and provider positioning, documented in
`docs/MODEL_TIERS.md`. Use the report to start a conversation, then validate
on a sample of real traffic.

**3. Do you use AI to calculate the savings?**

No. The cost engine is deterministic code. The same input always gives the
same output. AI is optional and used only to turn a plain-English description
into form fields. You can review and edit every field before any cost is
calculated. The app works fully with AI turned off.

**4. Which providers and models are supported?**

Six providers: OpenAI, Anthropic, Google (Gemini), Mistral, DeepSeek, and
open-weight models served by Groq. The catalog has 16 models, including a
flagship, mid-tier, and small model for each provider where available.

**5. What is Meterline's committed capacity discount?**

Meterline sells committed-use API capacity at a discount and runs a routing
gateway. The calculator assumes a flat 20% discount on the remaining cost
after the other levers. It is applied last so it does not double-count
savings. You can change the discount in the assumptions panel.
