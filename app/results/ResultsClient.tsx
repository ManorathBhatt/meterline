'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { computeEngine } from '@/lib/cost-engine'
import { getModelById, getModelOptionsForLine } from '@/lib/models'
import { inputClass, labelClass } from '@/components/formStyles'
import { fromPercent, toPercent } from '@/lib/percent'
import {
  Assumptions,
  SPEND_BAND_LABELS,
  SpendBand,
  WorkloadLine,
} from '@/lib/schema'

interface ResultsClientProps {
  initialWorkload: WorkloadLine[]
  initialAssumptions: Assumptions
}

function money(value: number, digits = 2): string {
  return `$${value.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`
}

function modelName(id: string): string {
  return getModelById(id)?.displayName ?? id
}

export default function ResultsClient({ initialWorkload, initialAssumptions }: ResultsClientProps) {
  const [assumptions, setAssumptions] = useState<Assumptions>(initialAssumptions)
  const [copied, setCopied] = useState(false)

  const [email, setEmail] = useState('')
  const [company, setCompany] = useState('')
  const [role, setRole] = useState('')
  const [spendBand, setSpendBand] = useState<SpendBand | ''>('')
  const [honeypot, setHoneypot] = useState('')
  const [leadStatus, setLeadStatus] = useState<'idle' | 'sending' | 'sent'>('idle')
  const [leadError, setLeadError] = useState<string | null>(null)
  const [emailSent, setEmailSent] = useState(false)

  const result = useMemo(
    () => computeEngine(initialWorkload, assumptions),
    [initialWorkload, assumptions],
  )

  const buildShareUrl = (): string => {
    const params = new URLSearchParams()
    params.set('workload', JSON.stringify(initialWorkload))
    params.set('assumptions', JSON.stringify(assumptions))
    const origin = typeof window !== 'undefined' ? window.location.origin : ''
    return `${origin}/results?${params.toString()}`
  }

  const copyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(buildShareUrl())
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  const submitLead = async (e: React.FormEvent) => {
    e.preventDefault()
    setLeadError(null)
    setLeadStatus('sending')
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          company: company || undefined,
          role: role || undefined,
          spendBand: spendBand || undefined,
          reportUrl: buildShareUrl(),
          monthlySavings: result.monthlySavings,
          website: honeypot,
        }),
      })
      const data = (await res.json().catch(() => null)) as
        | { ok?: boolean; emailSent?: boolean; error?: string }
        | null
      if (!res.ok || !data?.ok) {
        setLeadError(data?.error || 'Could not save your email. Copy the report link instead.')
        setLeadStatus('idle')
        return
      }
      setEmailSent(Boolean(data.emailSent))
      setLeadStatus('sent')
    } catch {
      setLeadError('Could not reach the server. Copy the report link instead.')
      setLeadStatus('idle')
    }
  }

  if (initialWorkload.length === 0) {
    return (
      <div className="min-h-screen bg-slate-50 px-4 py-16">
        <div className="mx-auto max-w-xl rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-2xl font-bold text-slate-900">No report data found</h1>
          <p className="mt-2 text-slate-600">
            This link does not contain a valid workload. Enter your usage on the form to create a
            report.
          </p>
          <Link
            href="/"
            className="mt-6 inline-block rounded-md bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Build a report
          </Link>
        </div>
      </div>
    )
  }

  const highSavings = result.monthlySavings >= 1000
  const lowSavings = !highSavings && (result.monthlySavings < 50 || result.savingsPct < 5)
  const maxLever = Math.max(...result.leverSavings.map((l) => l.savings), 1)

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-lg font-bold text-white">
              M
            </div>
            <div>
              <div className="text-xl font-bold tracking-tight text-slate-900">Meterline</div>
              <div className="text-xs text-slate-500">LLM Cost Optimizer report</div>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={copyShareLink}
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              {copied ? 'Link copied' : 'Copy shareable link'}
            </button>
            <Link
              href="/"
              className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              New report
            </Link>
          </div>
        </header>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Your savings summary</h1>
          <div className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-5">
            <div className="rounded-lg bg-slate-50 p-4">
              <div className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Current monthly spend
              </div>
              <div className="mt-1 text-2xl font-bold text-slate-900">{money(result.baseline)}</div>
            </div>
            <div className="rounded-lg bg-slate-50 p-4">
              <div className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Optimized monthly spend
              </div>
              <div className="mt-1 text-2xl font-bold text-slate-900">{money(result.optimized)}</div>
            </div>
            <div className="rounded-lg bg-emerald-50 p-4">
              <div className="text-xs font-medium uppercase tracking-wide text-emerald-700">
                Monthly savings
              </div>
              <div className="mt-1 text-2xl font-bold text-emerald-700">
                {money(result.monthlySavings)}
              </div>
            </div>
            <div className="rounded-lg bg-emerald-50 p-4">
              <div className="text-xs font-medium uppercase tracking-wide text-emerald-700">
                Annual savings
              </div>
              <div className="mt-1 text-2xl font-bold text-emerald-700">
                {money(result.annualSavings)}
              </div>
            </div>
            <div className="rounded-lg bg-indigo-50 p-4">
              <div className="text-xs font-medium uppercase tracking-wide text-indigo-700">
                Savings percentage
              </div>
              <div className="mt-1 text-2xl font-bold text-indigo-700">
                {result.savingsPct.toFixed(1)}%
              </div>
            </div>
          </div>
        </section>

        {highSavings && (
          <section className="mt-6 rounded-xl border border-indigo-200 bg-indigo-600 p-6 text-white shadow-sm">
            <h2 className="text-xl font-bold">
              You could save {money(result.monthlySavings, 0)} per month
            </h2>
            <p className="mt-2 max-w-2xl text-indigo-100">
              Meterline sells committed-use API capacity at a discount and runs a routing gateway
              that sends each request to the cheapest model that can handle it. Teams with savings
              above $1,000 per month are exactly who we work with.
            </p>
            <a
              href="mailto:hello@meterline.example?subject=Meterline%20savings%20review"
              className="mt-4 inline-block rounded-md bg-white px-5 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-50"
            >
              Talk to Meterline
            </a>
          </section>
        )}

        {lowSavings && (
          <section className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-6 shadow-sm">
            <h2 className="text-xl font-bold text-emerald-900">
              Your setup is already efficient
            </h2>
            <p className="mt-2 max-w-2xl text-emerald-800">
              We found less than $50 per month in savings, or under 5% of your bill. We will not
              invent savings. If you want to know when prices drop for your stack, leave your email
              below.
            </p>
            <a
              href="#lead-form"
              className="mt-4 inline-block rounded-md bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
            >
              Tell me when prices drop
            </a>
          </section>
        )}

        <section className="mt-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Lever contribution</h2>
          <p className="mt-1 text-sm text-slate-600">
            Levers are applied in order: one model lever per line (downgrade or routing), then
            caching, batch pricing, and committed capacity. Each line uses only one model lever,
            so the bars show real, non-overlapping savings from each step.
          </p>
          <div className="mt-5 space-y-4">
            {result.leverSavings.map((l) => (
              <div key={l.lever}>
                <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                  <span className="font-medium text-slate-800">{l.label}</span>
                  <span className="font-semibold text-slate-900">{money(l.savings)}</span>
                </div>
                <div className="mt-1 h-3 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-3 rounded-full bg-indigo-500"
                    style={{ width: `${Math.min(100, (l.savings / maxLever) * 100)}%` }}
                  />
                </div>
                <p className="mt-1 text-xs text-slate-500">{l.detail}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Per-line breakdown</h2>
          <div className="mt-4 space-y-5">
            {result.lines.map((lineResult, index) => {
              const line = lineResult.line
              const options = getModelOptionsForLine(line, 3)
              const lineBuckets = result.buckets[index]?.buckets ?? []
              const modelPath =
                lineResult.modelLever === 'routing'
                  ? lineBuckets
                      .map(
                        (bucket) =>
                          `${modelName(bucket.modelId)} (${Math.round(bucket.requestShare * 100)}%)`,
                      )
                      .join(' + ')
                  : lineResult.modelLever === 'downgrade' &&
                      lineResult.recommendedModelIds.length > 0
                    ? `${modelName(lineResult.currentModelId)} → ${modelName(lineResult.recommendedModelIds[0])}`
                    : modelName(lineResult.currentModelId)
              return (
                <div
                  key={`${line.id ?? 'line'}-${index}`}
                  className="rounded-lg border border-slate-200 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-slate-900">
                        Line {index + 1}: {line.taskType} · {line.requestsPerMonth.toLocaleString('en-US')} requests/mo
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-600">
                        <span>{modelPath}</span>
                        {lineResult.modelLever !== 'none' && (
                          <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700">
                            {lineResult.modelLever === 'routing' ? 'Routing' : 'Downgrade'}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm text-slate-500">
                        {money(lineResult.baselineCost)} → {money(lineResult.optimizedCost)}
                      </div>
                      <div className="text-base font-bold text-emerald-700">
                        Save {money(lineResult.savings)}/mo
                      </div>
                    </div>
                  </div>
                  <p className="mt-2 text-sm text-slate-700">{lineResult.reason}</p>

                  {options.length === 0 ? (
                    <p className="mt-3 text-sm text-slate-600">
                      No catalog model meets this quality requirement for this task.
                    </p>
                  ) : (
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full min-w-[640px] text-left text-sm">
                      <caption className="sr-only">
                        Top three model options for workload line {index + 1}
                      </caption>
                      <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                        <tr>
                          <th className="py-2 pr-3 font-medium">Model option</th>
                          <th className="py-2 pr-3 font-medium">Tier for task</th>
                          <th className="py-2 pr-3 font-medium">Input / output per MTok</th>
                          <th className="py-2 pr-3 font-medium">Est. monthly cost</th>
                          <th className="py-2 font-medium">Trade-off</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {options.map((option) => (
                          <tr key={option.model.id}>
                            <td className="py-2 pr-3 font-medium text-slate-900">
                              {option.model.displayName}
                              <div className="text-xs font-normal text-slate-500">
                                {option.model.provider}
                              </div>
                            </td>
                            <td className="py-2 pr-3 capitalize text-slate-700">{option.tier}</td>
                            <td className="py-2 pr-3 text-slate-700">
                              ${option.model.inputPricePerMTok.toFixed(2)} / $
                              {option.model.outputPricePerMTok.toFixed(2)}
                            </td>
                            <td className="py-2 pr-3 text-slate-700">{money(option.monthlyCost)}</td>
                            <td className="py-2 text-slate-600">{option.tradeoff}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  )}
                </div>
              )
            })}
          </div>
        </section>

        <section className="mt-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Assumptions</h2>
          <p className="mt-1 text-sm text-slate-600">
            Edit these values to see how the result changes. The copied shareable link includes
            these values.
          </p>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            <label className={labelClass} htmlFor="results-cache-hit">
              Cache hit rate (%)
              <input
                id="results-cache-hit"
                type="number"
                min={0}
                max={100}
                step={1}
                value={toPercent(assumptions.cacheHitRate)}
                onChange={(e) =>
                  setAssumptions((prev) => ({ ...prev, cacheHitRate: fromPercent(e.target.value) }))
                }
                className={inputClass}
              />
            </label>
            <label className={labelClass} htmlFor="results-committed">
              Committed capacity discount (%)
              <input
                id="results-committed"
                type="number"
                min={0}
                max={100}
                step={1}
                value={toPercent(assumptions.committedCapacityDiscount)}
                onChange={(e) =>
                  setAssumptions((prev) => ({
                    ...prev,
                    committedCapacityDiscount: fromPercent(e.target.value),
                  }))
                }
                className={inputClass}
              />
            </label>
          </div>
          <dl className="mt-4 grid grid-cols-1 gap-2 text-sm text-slate-600 md:grid-cols-2">
            <div>
              <dt className="inline font-medium text-slate-700">Default routable share for new lines: </dt>
              <dd className="inline">{toPercent(assumptions.routablePctDefault)}%</dd>
            </div>
            <div>
              <dt className="inline font-medium text-slate-700">Default batch-eligible share for new lines: </dt>
              <dd className="inline">{toPercent(assumptions.batchEligiblePctDefault)}%</dd>
            </div>
            <div>
              <dt className="inline font-medium text-slate-700">Pricing unit: </dt>
              <dd className="inline">USD per 1,000,000 tokens</dd>
            </div>
          </dl>
        </section>

        <section id="lead-form" className="mt-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">
            {lowSavings ? 'Tell me when prices drop for my stack' : 'Save this report'}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            We ask for your email only after you have seen your results. Your email and company name
            are never put in the public report link.
          </p>

          {leadStatus === 'sent' ? (
            <div role="status" className="mt-4 rounded-md bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              Thanks. Your report is saved.
              {emailSent
                ? ' Check your inbox for the report link.'
                : ' Copy the shareable link above to keep it.'}
            </div>
          ) : (
            <form onSubmit={submitLead} className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
              <label className={labelClass} htmlFor="lead-email">
                Email (required)
                <input
                  id="lead-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputClass}
                  placeholder="you@company.com"
                />
              </label>
              <label className={labelClass} htmlFor="lead-company">
                Company (optional)
                <input
                  id="lead-company"
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  className={inputClass}
                />
              </label>
              <label className={labelClass} htmlFor="lead-role">
                Role (optional)
                <input
                  id="lead-role"
                  type="text"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className={inputClass}
                  placeholder="CTO, Head of Engineering, Founder"
                />
              </label>
              <label className={labelClass} htmlFor="lead-spend">
                Monthly LLM spend (optional)
                <select
                  id="lead-spend"
                  value={spendBand}
                  onChange={(e) => setSpendBand(e.target.value as SpendBand | '')}
                  className={inputClass}
                >
                  <option value="">Select a range</option>
                  {(Object.keys(SPEND_BAND_LABELS) as SpendBand[]).map((band) => (
                    <option key={band} value={band}>
                      {SPEND_BAND_LABELS[band]}
                    </option>
                  ))}
                </select>
              </label>

              <div className="hidden" aria-hidden="true">
                <label htmlFor="lead-website">Website</label>
                <input
                  id="lead-website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </div>

              <div className="md:col-span-2">
                <button
                  type="submit"
                  disabled={leadStatus === 'sending'}
                  className="rounded-md bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {leadStatus === 'sending' ? 'Saving…' : 'Email me the report link'}
                </button>
                {leadError && (
                  <p role="alert" className="mt-3 rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700">
                    {leadError}
                  </p>
                )}
              </div>
            </form>
          )}
        </section>

        <footer className="mt-10 border-t border-slate-200 pt-6 text-xs text-slate-500">
          Cost calculation is deterministic. AI is used only for optional plain-English intake. See
          docs/PRICING_SOURCES.md and docs/MODEL_TIERS.md for every price and tier source.
        </footer>
      </div>
    </div>
  )
}
