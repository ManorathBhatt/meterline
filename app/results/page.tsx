import type { Metadata } from 'next'
import { AssumptionsSchema, DEFAULT_ASSUMPTIONS, WorkloadSchema } from '@/lib/schema'
import type { Assumptions, WorkloadLine } from '@/lib/schema'
import { computeEngine } from '@/lib/cost-engine'
import ResultsClient from './ResultsClient'

type SearchParams = Promise<Record<string, string | string[] | undefined>>

interface ParsedReport {
  workload: WorkloadLine[]
  assumptions: Assumptions
}

function parseReportParams(params: Record<string, string | string[] | undefined>): ParsedReport {
  const rawWorkload = typeof params.workload === 'string' ? params.workload : undefined
  const rawAssumptions = typeof params.assumptions === 'string' ? params.assumptions : undefined

  let workload: WorkloadLine[] = []
  if (rawWorkload) {
    try {
      const parsed: unknown = JSON.parse(rawWorkload)
      const result = WorkloadSchema.safeParse(parsed)
      if (result.success) workload = result.data
    } catch {
      workload = []
    }
  }

  let assumptions: Assumptions = { ...DEFAULT_ASSUMPTIONS }
  if (rawAssumptions) {
    try {
      const parsed: unknown = JSON.parse(rawAssumptions)
      const result = AssumptionsSchema.safeParse(parsed)
      if (result.success) assumptions = result.data
    } catch {
      assumptions = { ...DEFAULT_ASSUMPTIONS }
    }
  }

  return { workload, assumptions }
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: SearchParams
}): Promise<Metadata> {
  const params = await searchParams
  const { workload, assumptions } = parseReportParams(params)
  if (workload.length === 0) {
    return {
      title: 'Meterline — LLM Cost Optimizer',
      description: 'Estimate your LLM API bill and find cheaper models that meet your quality bar.',
    }
  }

  const result = computeEngine(workload, assumptions)
  const monthly = Math.round(result.monthlySavings)
  const annual = Math.round(result.annualSavings)
  const pct = Math.round(result.savingsPct)
  const title = `Save $${monthly.toLocaleString('en-US')}/mo on LLM costs — Meterline`
  const description = `Current spend $${Math.round(result.baseline).toLocaleString('en-US')}/mo → optimized $${Math.round(result.optimized).toLocaleString('en-US')}/mo. Save $${annual.toLocaleString('en-US')}/year (${pct}%).`
  const ogImage = `/api/og?monthly=${monthly}&annual=${annual}&pct=${pct}`

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'website',
      images: [{ url: ogImage, width: 1200, height: 630, alt: `Save $${monthly}/month with Meterline` }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImage],
    },
  }
}

export default async function ResultsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const { workload, assumptions } = parseReportParams(params)
  return <ResultsClient initialWorkload={workload} initialAssumptions={assumptions} />
}
