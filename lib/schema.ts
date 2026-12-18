import { z } from 'zod'

export const TaskTypeSchema = z.enum([
  'chat',
  'classification',
  'summarization',
  'code',
  'rag',
  'agentic',
])

export type TaskType = z.infer<typeof TaskTypeSchema>

export const QualityTierSchema = z.enum(['frontier', 'mid', 'cheap'])

export type QualityTier = z.infer<typeof QualityTierSchema>

export const ModelSchema = z.object({
  id: z.string().min(1),
  provider: z.string().min(1),
  displayName: z.string().min(1),
  inputPricePerMTok: z.number().nonnegative(),
  outputPricePerMTok: z.number().nonnegative(),
  cacheReadPricePerMTok: z.number().nonnegative(),
  batchDiscount: z.number().min(0).max(1),
  batchStacksWithCaching: z.boolean(),
  qualityTier: z.record(TaskTypeSchema, QualityTierSchema),
})

export type Model = z.infer<typeof ModelSchema>

export const WorkloadLineSchema = z.object({
  id: z.string().optional(),
  taskType: TaskTypeSchema,
  currentModelId: z.string().min(1),
  requestsPerMonth: z.number().int().nonnegative(),
  inputTokensPerRequest: z.number().nonnegative(),
  outputTokensPerRequest: z.number().nonnegative(),
  requiredQuality: QualityTierSchema,
  cacheablePrefixPct: z.number().min(0).max(1),
  batchEligiblePct: z.number().min(0).max(1),
  routablePct: z.number().min(0).max(1),
})

export type WorkloadLine = z.infer<typeof WorkloadLineSchema>

export const WorkloadSchema = z.array(WorkloadLineSchema).min(1).max(20)

export const AssumptionsSchema = z.object({
  cacheHitRate: z.number().min(0).max(1),
  routablePctDefault: z.number().min(0).max(1),
  batchEligiblePctDefault: z.number().min(0).max(1),
  committedCapacityDiscount: z.number().min(0).max(1),
})

export type Assumptions = z.infer<typeof AssumptionsSchema>

export const DEFAULT_ASSUMPTIONS: Assumptions = {
  cacheHitRate: 0.8,
  routablePctDefault: 0.3,
  batchEligiblePctDefault: 0.0,
  committedCapacityDiscount: 0.20,
}

export const MAX_INTAKE_CHARS = 2000

export const AIParseRequestSchema = z.object({
  text: z.string().trim().min(1).max(MAX_INTAKE_CHARS),
})

export type AIParseRequest = z.infer<typeof AIParseRequestSchema>

export const AIParseLineSchema = WorkloadLineSchema.omit({ id: true })

export type AIParseLine = z.infer<typeof AIParseLineSchema>

export const AIParseResponseSchema = z.object({
  lines: z.array(AIParseLineSchema).min(1).max(10),
})

export const SpendBandSchema = z.enum([
  'under_100',
  '100_500',
  '500_2000',
  '2000_10000',
  'over_10000',
])

export type SpendBand = z.infer<typeof SpendBandSchema>

export const SPEND_BAND_LABELS: Record<SpendBand, string> = {
  under_100: 'Under $100 / month',
  '100_500': '$100 – $500 / month',
  '500_2000': '$500 – $2,000 / month',
  '2000_10000': '$2,000 – $10,000 / month',
  over_10000: 'Over $10,000 / month',
}

export const LeadSchema = z.object({
  email: z.string().trim().email().max(254),
  company: z.string().trim().max(120).optional(),
  role: z.string().trim().max(120).optional(),
  spendBand: SpendBandSchema.optional(),
  reportUrl: z.string().url().max(20000),
  monthlySavings: z.number().nonnegative().optional(),
  // Honeypot field. Real users never fill it. The route drops filled values.
  website: z.string().max(200).optional(),
})
