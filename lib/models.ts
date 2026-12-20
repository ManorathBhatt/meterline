import type { Model, QualityTier, TaskType, WorkloadLine } from './schema'

// Every price here must also appear in docs/PRICING_SOURCES.md with a source URL.
// Prices are USD per 1,000,000 tokens (MTok), standard tier, checked 2026-12-18.
// Model IDs are the exact API IDs shown on the provider's live pricing or model page.
export const MODELS: Model[] = [
  // OpenAI
  {
    id: 'gpt-6.3-astra',
    provider: 'OpenAI',
    displayName: 'GPT-6.3 Astra',
    inputPricePerMTok: 8.0,
    outputPricePerMTok: 40.0,
    cacheReadPricePerMTok: 0.4,
    batchDiscount: 0.5,
    batchStacksWithCaching: true,
    qualityTier: {
      chat: 'frontier',
      classification: 'frontier',
      summarization: 'frontier',
      code: 'frontier',
      rag: 'frontier',
      agentic: 'frontier',
    },
  },
  {
    id: 'gpt-6.2-sol',
    provider: 'OpenAI',
    displayName: 'GPT-6.2 Sol',
    inputPricePerMTok: 2.0,
    outputPricePerMTok: 10.0,
    cacheReadPricePerMTok: 0.1,
    batchDiscount: 0.5,
    batchStacksWithCaching: true,
    qualityTier: {
      chat: 'mid',
      classification: 'mid',
      summarization: 'mid',
      code: 'mid',
      rag: 'mid',
      agentic: 'mid',
    },
  },
  {
    id: 'gpt-6-luna',
    provider: 'OpenAI',
    displayName: 'GPT-6 Luna',
    inputPricePerMTok: 0.1,
    outputPricePerMTok: 0.5,
    cacheReadPricePerMTok: 0.01,
    batchDiscount: 0.5,
    batchStacksWithCaching: true,
    qualityTier: {
      chat: 'cheap',
      classification: 'cheap',
      summarization: 'cheap',
      code: 'cheap',
      rag: 'cheap',
      agentic: 'cheap',
    },
  },
  // Anthropic
  {
    id: 'claude-fable-5-2',
    provider: 'Anthropic',
    displayName: 'Claude Fable 5.2',
    inputPricePerMTok: 8.0,
    outputPricePerMTok: 40.0,
    cacheReadPricePerMTok: 0.2,
    batchDiscount: 0.5,
    batchStacksWithCaching: true,
    qualityTier: {
      chat: 'frontier',
      classification: 'frontier',
      summarization: 'frontier',
      code: 'frontier',
      rag: 'frontier',
      agentic: 'frontier',
    },
  },
  {
    id: 'claude-sonnet-5-5',
    provider: 'Anthropic',
    displayName: 'Claude Sonnet 5.5',
    inputPricePerMTok: 2.0,
    outputPricePerMTok: 10.0,
    cacheReadPricePerMTok: 0.1,
    batchDiscount: 0.5,
    batchStacksWithCaching: true,
    qualityTier: {
      chat: 'mid',
      classification: 'mid',
      summarization: 'mid',
      code: 'mid',
      rag: 'mid',
      agentic: 'mid',
    },
  },
  {
    id: 'claude-haiku-5-5',
    provider: 'Anthropic',
    displayName: 'Claude Haiku 5.5',
    inputPricePerMTok: 0.1,
    outputPricePerMTok: 0.5,
    cacheReadPricePerMTok: 0.01,
    batchDiscount: 0.5,
    batchStacksWithCaching: true,
    qualityTier: {
      chat: 'cheap',
      classification: 'cheap',
      summarization: 'cheap',
      code: 'cheap',
      rag: 'cheap',
      agentic: 'cheap',
    },
  },
  // Google (Gemini)
  {
    id: 'gemini-4-carbon',
    provider: 'Google',
    displayName: 'Gemini 4 Carbon',
    inputPricePerMTok: 4.0,
    outputPricePerMTok: 20.0,
    cacheReadPricePerMTok: 0.2,
    batchDiscount: 0.5,
    batchStacksWithCaching: true,
    qualityTier: {
      chat: 'frontier',
      classification: 'frontier',
      summarization: 'frontier',
      code: 'frontier',
      rag: 'frontier',
      agentic: 'frontier',
    },
  },
  {
    id: 'gemini-4-hydrogen',
    provider: 'Google',
    displayName: 'Gemini 4 Hydrogen',
    inputPricePerMTok: 1.5,
    outputPricePerMTok: 7.5,
    cacheReadPricePerMTok: 0.075,
    batchDiscount: 0.5,
    batchStacksWithCaching: true,
    qualityTier: {
      chat: 'mid',
      classification: 'mid',
      summarization: 'mid',
      code: 'mid',
      rag: 'mid',
      agentic: 'mid',
    },
  },
  {
    id: 'gemini-3.5-flash-lite',
    provider: 'Google',
    displayName: 'Gemini 3.5 Flash-Lite',
    inputPricePerMTok: 0.3,
    outputPricePerMTok: 2.5,
    cacheReadPricePerMTok: 0.03,
    batchDiscount: 0.5,
    batchStacksWithCaching: true,
    qualityTier: {
      chat: 'cheap',
      classification: 'cheap',
      summarization: 'cheap',
      code: 'cheap',
      rag: 'cheap',
      agentic: 'cheap',
    },
  },
  // Mistral
  {
    id: 'mistral-large-4-0',
    provider: 'Mistral',
    displayName: 'Mistral Large 4',
    inputPricePerMTok: 0.7,
    outputPricePerMTok: 2.1,
    cacheReadPricePerMTok: 0.07,
    batchDiscount: 0.5,
    batchStacksWithCaching: true,
    qualityTier: {
      chat: 'frontier',
      classification: 'mid',
      summarization: 'frontier',
      code: 'mid',
      rag: 'frontier',
      agentic: 'mid',
    },
  },
  {
    id: 'mistral-small-4-0-26-03',
    provider: 'Mistral',
    displayName: 'Mistral Small 4',
    inputPricePerMTok: 0.15,
    outputPricePerMTok: 0.6,
    // Mistral lists no cached input price for this model. Caching is modeled
    // at the input price, so it produces no saving.
    cacheReadPricePerMTok: 0.15,
    batchDiscount: 0.5,
    batchStacksWithCaching: true,
    qualityTier: {
      chat: 'mid',
      classification: 'mid',
      summarization: 'mid',
      code: 'cheap',
      rag: 'mid',
      agentic: 'cheap',
    },
  },
  {
    id: 'ministral-3-3b-25-12',
    provider: 'Mistral',
    displayName: 'Ministral 3 3B',
    inputPricePerMTok: 0.1,
    outputPricePerMTok: 0.1,
    // Mistral lists no cached input price for this model. Caching is modeled
    // at the input price, so it produces no saving.
    cacheReadPricePerMTok: 0.1,
    batchDiscount: 0.5,
    batchStacksWithCaching: true,
    qualityTier: {
      chat: 'cheap',
      classification: 'cheap',
      summarization: 'cheap',
      code: 'cheap',
      rag: 'cheap',
      agentic: 'cheap',
    },
  },
  // DeepSeek (peak prices; off-peak is 50% lower)
  {
    id: 'deepseek-v4-pro',
    provider: 'DeepSeek',
    displayName: 'DeepSeek V4 Pro',
    inputPricePerMTok: 1.32,
    outputPricePerMTok: 3.96,
    cacheReadPricePerMTok: 0.044,
    batchDiscount: 0,
    batchStacksWithCaching: true,
    qualityTier: {
      chat: 'mid',
      classification: 'mid',
      summarization: 'mid',
      code: 'frontier',
      rag: 'frontier',
      agentic: 'frontier',
    },
  },
  {
    id: 'deepseek-flash',
    provider: 'DeepSeek',
    displayName: 'DeepSeek V4.1 Flash',
    inputPricePerMTok: 0.3,
    outputPricePerMTok: 1.2,
    cacheReadPricePerMTok: 0.006,
    batchDiscount: 0,
    batchStacksWithCaching: true,
    qualityTier: {
      chat: 'mid',
      classification: 'mid',
      summarization: 'mid',
      code: 'cheap',
      rag: 'mid',
      agentic: 'cheap',
    },
  },
  // Open-weight models served by Groq
  {
    id: 'openai/gpt-oss-120b',
    provider: 'Groq (open-weight)',
    displayName: 'GPT-OSS 120B',
    inputPricePerMTok: 0.33,
    outputPricePerMTok: 0.71,
    cacheReadPricePerMTok: 0.17,
    batchDiscount: 0.5,
    // Groq: batch tokens bill at the 50% batch rate regardless of cache
    // status. The two discounts do not stack.
    batchStacksWithCaching: false,
    qualityTier: {
      chat: 'mid',
      classification: 'mid',
      summarization: 'mid',
      code: 'cheap',
      rag: 'mid',
      agentic: 'cheap',
    },
  },
  {
    id: 'openai/gpt-oss-20b',
    provider: 'Groq (open-weight)',
    displayName: 'GPT-OSS 20B',
    inputPricePerMTok: 0.17,
    outputPricePerMTok: 0.36,
    cacheReadPricePerMTok: 0.09,
    batchDiscount: 0.5,
    batchStacksWithCaching: false,
    qualityTier: {
      chat: 'cheap',
      classification: 'cheap',
      summarization: 'cheap',
      code: 'cheap',
      rag: 'cheap',
      agentic: 'cheap',
    },
  },
]

const TIER_RANK: Record<QualityTier, number> = {
  frontier: 0,
  mid: 1,
  cheap: 2,
}

export function getModelById(id: string): Model | undefined {
  return MODELS.find((m) => m.id === id)
}

/** Models whose quality tier for the task is at or above the required tier. */
export function getModelsByTier(taskType: TaskType, minTier: QualityTier): Model[] {
  return MODELS.filter((m) => TIER_RANK[m.qualityTier[taskType]] <= TIER_RANK[minTier])
}

/** Cost of one line on a given model, using the line's input/output token mix. */
export function lineCostOnModel(line: WorkloadLine, model: Model): number {
  return (
    (line.requestsPerMonth *
      (line.inputTokensPerRequest * model.inputPricePerMTok +
        line.outputTokensPerRequest * model.outputPricePerMTok)) /
    1e6
  )
}

/**
 * Cheapest model whose quality tier meets the line's requiredQuality.
 * "Cheapest" means lowest cost for this line's actual input/output token mix,
 * not lowest sticker price. Ties break by input+output price, then model id.
 */
export function getCheapestQualifyingModel(line: WorkloadLine): Model | undefined {
  const eligible = getModelsByTier(line.taskType, line.requiredQuality)
  if (eligible.length === 0) return undefined
  return eligible.reduce((best, m) => {
    const bestCost = lineCostOnModel(line, best)
    const mCost = lineCostOnModel(line, m)
    if (mCost < bestCost - 1e-12) return m
    if (Math.abs(mCost - bestCost) <= 1e-12) {
      const bestSticker = best.inputPricePerMTok + best.outputPricePerMTok
      const mSticker = m.inputPricePerMTok + m.outputPricePerMTok
      if (mSticker < bestSticker - 1e-12) return m
      if (Math.abs(mSticker - bestSticker) <= 1e-12 && m.id < best.id) return m
    }
    return best
  })
}

export interface ModelOption {
  model: Model
  tier: QualityTier
  monthlyCost: number
  tradeoff: string
}

/** Top qualifying model options for a line, sorted by monthly cost. */
export function getModelOptionsForLine(line: WorkloadLine, limit = 3): ModelOption[] {
  const eligible = getModelsByTier(line.taskType, line.requiredQuality)
  const current = getModelById(line.currentModelId)
  const currentCost = current ? lineCostOnModel(line, current) : 0
  const sorted = [...eligible].sort((a, b) => {
    const diff = lineCostOnModel(line, a) - lineCostOnModel(line, b)
    if (Math.abs(diff) > 1e-12) return diff
    return a.id.localeCompare(b.id)
  })
  return sorted.slice(0, limit).map((model, index) => {
    const monthlyCost = lineCostOnModel(line, model)
    const tier = model.qualityTier[line.taskType]
    let tradeoff: string
    if (model.id === line.currentModelId) {
      tradeoff = 'Your current model'
    } else if (index === 0) {
      tradeoff = 'Cheapest qualifying option'
    } else if (TIER_RANK[tier] < TIER_RANK[line.requiredQuality]) {
      tradeoff = 'Higher quality than required, at a higher price'
    } else {
      tradeoff = 'Next cheapest qualifying option'
    }
    if (current && model.id !== current.id) {
      const delta = currentCost - monthlyCost
      tradeoff +=
        delta > 0
          ? ` — saves $${delta.toFixed(2)}/mo vs current`
          : ` — costs $${Math.abs(delta).toFixed(2)}/mo more than current`
    }
    return { model, tier, monthlyCost, tradeoff }
  })
}
