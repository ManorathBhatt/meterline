# Pricing Sources

All prices are USD per 1,000,000 tokens (MTok), standard list price, checked
**2026-12-18** on the live provider pages linked below. Batch discount is the
fraction off standard pricing (0.5 = 50% off). Cache read is the price for
cached input tokens.

Every price in `lib/models.ts` appears in this table. If a price is not here,
it must not be in the engine. Every model ID is the exact API ID shown on the
provider's live pricing or model page.

| Model | Provider | Input / MTok | Output / MTok | Cache Read / MTok | Batch Discount | Checked | Source URL |
|---|---|---|---|---|---|---|---|
| gpt-6.3-astra | OpenAI | 8.00 | 40.00 | 0.40 | 0.50 | 2026-12-18 | https://platform.openai.com/docs/pricing |
| gpt-6.2-sol | OpenAI | 2.00 | 10.00 | 0.10 | 0.50 | 2026-12-18 | https://platform.openai.com/docs/pricing |
| gpt-6-luna | OpenAI | 0.10 | 0.50 | 0.01 | 0.50 | 2026-12-18 | https://platform.openai.com/docs/pricing |
| claude-fable-5-2 | Anthropic | 8.00 | 40.00 | 0.20 | 0.50 | 2026-12-18 | https://platform.claude.com/docs/en/about-claude/pricing |
| claude-sonnet-5-5 | Anthropic | 2.00 | 10.00 | 0.10 | 0.50 | 2026-12-18 | https://platform.claude.com/docs/en/about-claude/pricing |
| claude-haiku-5-5 | Anthropic | 0.10 | 0.50 | 0.01 | 0.50 | 2026-12-18 | https://platform.claude.com/docs/en/about-claude/pricing |
| gemini-4-carbon | Google | 4.00 | 20.00 | 0.20 | 0.50 | 2026-12-18 | https://ai.google.dev/gemini-api/docs/pricing |
| gemini-4-hydrogen | Google | 1.50 | 7.50 | 0.075 | 0.50 | 2026-12-18 | https://ai.google.dev/gemini-api/docs/pricing |
| gemini-3.5-flash-lite | Google | 0.30 | 2.50 | 0.03 | 0.50 | 2026-12-18 | https://ai.google.dev/gemini-api/docs/pricing |
| mistral-large-4-0 | Mistral | 0.70 | 2.10 | 0.07 | 0.50 | 2026-12-18 | https://docs.mistral.ai/inference/pricing |
| mistral-small-4-0-26-03 | Mistral | 0.15 | 0.60 | 0.15* | 0.50 | 2026-12-18 | https://docs.mistral.ai/inference/pricing |
| ministral-3-3b-25-12 | Mistral | 0.10 | 0.10 | 0.10* | 0.50 | 2026-12-18 | https://docs.mistral.ai/inference/pricing |
| deepseek-v4-pro | DeepSeek | 1.32 | 3.96 | 0.044 | 0.00 | 2026-12-18 | https://api-docs.deepseek.com/quick_start/pricing |
| deepseek-flash | DeepSeek | 0.30 | 1.20 | 0.006 | 0.00 | 2026-12-18 | https://api-docs.deepseek.com/quick_start/pricing |
| openai/gpt-oss-120b | Groq (open-weight) | 0.33 | 0.71 | 0.17 | 0.50 | 2026-12-18 | https://console.groq.com/docs/model/openai/gpt-oss-120b |
| openai/gpt-oss-20b | Groq (open-weight) | 0.17 | 0.36 | 0.09 | 0.50 | 2026-12-18 | https://console.groq.com/docs/model/openai/gpt-oss-20b |

\* Mistral lists no cached input price for Mistral Small 4 or Ministral 3 3B.
The cache-read price is set to the input price, so caching produces no saving
for those two models.

## Notes and assumptions

- **OpenAI**: Batch API is 50% off standard prices. Cached input prices are
  from the standard pricing table. Prices shown are short-context Standard
  rates (up to 272,000 input tokens). Long-context rates are higher (for
  example GPT-6.3 Astra is $16 input / $60 output above 272,000 tokens).
  Older GPT-4.1 and GPT-4o models are deprecated or retiring in January 2027,
  so they are not in the catalog.
- **Anthropic**: Batch API is 50% off input and output. Model IDs use hyphens
  (`claude-fable-5-2`, `claude-sonnet-5-5`, `claude-haiku-5-5`), as shown on
  the live Models overview page. Cache read is the "cache hits and refreshes"
  price: 2.5% of input for Fable 5.2 ($0.20), 5% for Sonnet 5.5 ($0.10), and
  10% for Haiku 5.5 ($0.01). Haiku 5.5 prices shown are for prompts up to
  100,000 tokens; prompts over 100,000 tokens cost more.
- **Google**: Batch API is 50% off. Gemini 4 implicit caching is 95% off input
  ($4.00 -> $0.20, $1.50 -> $0.075). Gemini 3.5 Flash-Lite caching is 90% off
  ($0.30 -> $0.03). Prices shown are for prompts up to 200,000 tokens.
- **Mistral**: Batch API is 50% off (Mistral Batch Processing docs). Cached
  input is 10% of the input price for most models, and the pricing page lists
  $0.07 for Mistral Large 4. The pricing page lists no cached input price for
  Mistral Small 4 or Ministral 3 3B, so those rows use the input price as the
  cache-read price (no caching saving). API IDs are the versioned IDs from the
  model pages: `mistral-large-4-0`, `mistral-small-4-0-26-03`,
  `ministral-3-3b-25-12`.
- **DeepSeek**: Prices shown are **peak** rates. Off-peak rates are 50% lower
  (for example deepseek-flash is $0.15 input / $0.60 output off-peak). Peak
  hours are 01:00–04:00 and 06:00–10:00 UTC on weekdays. DeepSeek has no batch
  API discount, so `batchDiscount` is 0. Using peak prices keeps the estimate
  conservative. Cache hit prices are $0.044 (Pro) and $0.006 (Flash).
- **Groq (open-weight)**: API IDs are namespaced: `openai/gpt-oss-120b` and
  `openai/gpt-oss-20b`. Batch API is 50% off. Prompt caching is automatic and
  gives 50% off cached input. **Batch and caching do not stack**: Groq bills
  all batch tokens at the 50% batch rate regardless of cache status. The
  engine models this with `batchStacksWithCaching: false`. Groq's Llama 3.3
  70B is Enterprise/contact-sales as of December 2026, so it is not used as a
  public price.
- **Committed capacity**: Meterline's flat 20% discount is an assignment
  assumption, not a provider price. It is applied last in the engine.

## What is not included

- Long-context surcharges (prompts above each provider's standard threshold).
- Cache write costs (Anthropic charges 1.25x input for 5-minute cache writes;
  the engine models cache reads only, which is the steady-state saving).
- Off-peak scheduling discounts for DeepSeek.
- Taxes, regional uplifts, and enterprise contracts.
