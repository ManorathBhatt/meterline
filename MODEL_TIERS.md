# Model Tiers

Quality tiers are assigned **per task type**. A model's tier for a task is the
quality level a reasonable engineering team would accept for production use on
that task:

- `frontier`: best available quality; use when errors are expensive.
- `mid`: good enough for most production work at a lower price.
- `cheap`: acceptable for low-stakes, high-volume work (classification,
  extraction, simple chat, routing).

The engine uses these tiers to find the cheapest model that meets the user's
`requiredQuality` for the line's `taskType`. The tier map in `lib/models.ts`
must match this document.

## Sources used for placement

- LMArena leaderboard (human preference, chat and general tasks):
  https://lmarena.ai/leaderboard
- Artificial Analysis model leaderboards (quality, price, speed):
  https://artificialanalysis.ai/leaderboards/models
- SWE-bench (coding agents): https://www.swebench.com/
- Provider model pages and pricing pages linked in `PRICING_SOURCES.md`.

## Where we used judgment

We did not run our own evaluations. Tier placement is a product judgment based
on public leaderboards, provider positioning, and price. The main judgment
calls:

- **Mistral Large 4** is frontier for chat, summarization, and RAG because it
  is Mistral's flagship and scores near the top of open-weight leaderboards.
  It is mid for code and agentic work because public coding/agentic
  leaderboards put dedicated frontier coding models ahead of it.
- **DeepSeek V4 Pro** is frontier for code, RAG, and agentic work (strong
  reasoning and coding scores) and mid for chat, classification, and
  summarization.
- **DeepSeek V4.1 Flash** and **GPT-OSS 120B** are mid for chat,
  classification, summarization, and RAG, and cheap for code and agentic work.
- **Mistral Small 4** is mid for chat, classification, summarization, and RAG,
  and cheap for code and agentic work.
- **GPT-OSS 20B**, **Ministral 3 3B**, **GPT-6 Luna**, **Claude Haiku 5.5**,
  and **Gemini 3.5 Flash-Lite** are cheap for all tasks. They are small models
  intended for high-volume, low-stakes work.
- **Gemini 4 Carbon**, **GPT-6.3 Astra**, and **Claude Fable 5.2** are frontier
  for all tasks. They are the flagship models from their providers.

If a user needs a stricter guarantee than these tiers give, they should set
`requiredQuality` to `frontier`. The engine will then only recommend models
marked frontier for that task.

## chat

| Tier | Models | Source |
|---|---|---|
| frontier | gpt-6.3-astra, claude-fable-5-2, gemini-4-carbon, mistral-large-4-0 | https://lmarena.ai/leaderboard |
| mid | gpt-6.2-sol, claude-sonnet-5-5, gemini-4-hydrogen, mistral-small-4-0-26-03, deepseek-v4-pro, deepseek-flash, openai/gpt-oss-120b | https://artificialanalysis.ai/leaderboards/models |
| cheap | gpt-6-luna, claude-haiku-5-5, gemini-3.5-flash-lite, ministral-3-3b-25-12, openai/gpt-oss-20b | https://artificialanalysis.ai/leaderboards/models |

## classification

| Tier | Models | Source |
|---|---|---|
| frontier | gpt-6.3-astra, claude-fable-5-2, gemini-4-carbon | https://lmarena.ai/leaderboard |
| mid | gpt-6.2-sol, claude-sonnet-5-5, gemini-4-hydrogen, mistral-large-4-0, mistral-small-4-0-26-03, deepseek-v4-pro, deepseek-flash, openai/gpt-oss-120b | https://artificialanalysis.ai/leaderboards/models |
| cheap | gpt-6-luna, claude-haiku-5-5, gemini-3.5-flash-lite, ministral-3-3b-25-12, openai/gpt-oss-20b | https://artificialanalysis.ai/leaderboards/models |

## summarization

| Tier | Models | Source |
|---|---|---|
| frontier | gpt-6.3-astra, claude-fable-5-2, gemini-4-carbon, mistral-large-4-0 | https://lmarena.ai/leaderboard |
| mid | gpt-6.2-sol, claude-sonnet-5-5, gemini-4-hydrogen, mistral-small-4-0-26-03, deepseek-v4-pro, deepseek-flash, openai/gpt-oss-120b | https://artificialanalysis.ai/leaderboards/models |
| cheap | gpt-6-luna, claude-haiku-5-5, gemini-3.5-flash-lite, ministral-3-3b-25-12, openai/gpt-oss-20b | https://artificialanalysis.ai/leaderboards/models |

## code

| Tier | Models | Source |
|---|---|---|
| frontier | gpt-6.3-astra, claude-fable-5-2, gemini-4-carbon, deepseek-v4-pro | https://www.swebench.com/ |
| mid | gpt-6.2-sol, claude-sonnet-5-5, gemini-4-hydrogen, mistral-large-4-0 | https://www.swebench.com/ |
| cheap | gpt-6-luna, claude-haiku-5-5, gemini-3.5-flash-lite, mistral-small-4-0-26-03, ministral-3-3b-25-12, deepseek-flash, openai/gpt-oss-120b, openai/gpt-oss-20b | https://artificialanalysis.ai/leaderboards/models |

## rag

| Tier | Models | Source |
|---|---|---|
| frontier | gpt-6.3-astra, claude-fable-5-2, gemini-4-carbon, mistral-large-4-0, deepseek-v4-pro | https://lmarena.ai/leaderboard |
| mid | gpt-6.2-sol, claude-sonnet-5-5, gemini-4-hydrogen, mistral-small-4-0-26-03, deepseek-flash, openai/gpt-oss-120b | https://artificialanalysis.ai/leaderboards/models |
| cheap | gpt-6-luna, claude-haiku-5-5, gemini-3.5-flash-lite, ministral-3-3b-25-12, openai/gpt-oss-20b | https://artificialanalysis.ai/leaderboards/models |

## agentic

| Tier | Models | Source |
|---|---|---|
| frontier | gpt-6.3-astra, claude-fable-5-2, gemini-4-carbon, deepseek-v4-pro | https://www.swebench.com/ |
| mid | gpt-6.2-sol, claude-sonnet-5-5, gemini-4-hydrogen, mistral-large-4-0 | https://www.swebench.com/ |
| cheap | gpt-6-luna, claude-haiku-5-5, gemini-3.5-flash-lite, mistral-small-4-0-26-03, ministral-3-3b-25-12, deepseek-flash, openai/gpt-oss-120b, openai/gpt-oss-20b | https://artificialanalysis.ai/leaderboards/models |
