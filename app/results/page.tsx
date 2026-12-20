import type { Metadata } from 'next'
import { computeEngine } from '@/lib/cost-engine'
import { parseReportParams, type ShareSearchParams } from '@/lib/report-params'
import ResultsClient from './ResultsClient'

type SearchParams = Promise<ShareSearchParams>

export async function generateMetadata({
  searchParams,
}: {
  searchParams: SearchParams
}): Promise<Metadata> {
  const params = await searchParams
  const { workload, assumptions } = parseReportParams(params)
  if (workload.length === 0) {
    const title = 'Meterline — LLM Cost Optimizer'
    const description = 'Estimate your LLM API bill and find cheaper models that meet your quality bar.'
    const ogImage = '/screenshots/og.png'
    return {
      title,
      description,
      openGraph: {
        title,
        description,
        url: '/results',
        type: 'website',
        images: [{ url: ogImage, width: 1200, height: 630, alt: title }],
      },
      twitter: {
        card: 'summary_large_image',
        title,
        description,
        images: [ogImage],
      },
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
      url: '/results',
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
