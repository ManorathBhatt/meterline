'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import LineFields from '@/components/LineFields'
import { inputClass, labelClass } from '@/components/formStyles'
import { fromPercent, toPercent } from '@/lib/percent'
import { DEFAULT_ASSUMPTIONS, MAX_INTAKE_CHARS, MAX_WORKLOAD_LINES } from '@/lib/constants'
import type { AIParseLine, Assumptions, WorkloadLine } from '@/lib/schema'
import { loadAssumptions, loadWorkload, saveAssumptions, saveWorkload } from '@/lib/storage'
import { buildShareUrl } from '@/lib/share'

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

function aiLinesToWorkload(lines: AIParseLine[]): WorkloadLine[] {
  return lines.map((line, index) => ({
    ...line,
    id: `ai-${Date.now()}-${index}`,
  }))
}

function makeLine(assumptions: Assumptions, id: string): WorkloadLine {
  return {
    id,
    taskType: 'chat',
    currentModelId: 'gpt-6.3-astra',
    requestsPerMonth: 10000,
    inputTokensPerRequest: 1000,
    outputTokensPerRequest: 500,
    requiredQuality: 'mid',
    cacheablePrefixPct: 0.5,
    batchEligiblePct: assumptions.batchEligiblePctDefault,
    routablePct: assumptions.routablePctDefault,
  }
}

export default function WorkloadForm() {
  const router = useRouter()
  const [lines, setLines] = useState<WorkloadLine[]>([makeLine(DEFAULT_ASSUMPTIONS, 'line-1')])
  const [assumptions, setAssumptions] = useState<Assumptions>({ ...DEFAULT_ASSUMPTIONS })
  const [hydrated, setHydrated] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [aiText, setAiText] = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const [aiMessage, setAiMessage] = useState<string | null>(null)
  const [aiError, setAiError] = useState<string | null>(null)
  const [reviewLines, setReviewLines] = useState<WorkloadLine[] | null>(null)

  useEffect(() => {
    const savedAssumptions = loadAssumptions()
    const savedLines = loadWorkload()
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAssumptions(savedAssumptions)
    setLines(savedLines.length > 0 ? savedLines : [makeLine(savedAssumptions, makeId('line'))])
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (hydrated) saveWorkload(lines)
  }, [lines, hydrated])

  useEffect(() => {
    if (hydrated) saveAssumptions(assumptions)
  }, [assumptions, hydrated])

  const updateLine = (index: number, patch: Partial<WorkloadLine>) => {
    setLines((prev) => prev.map((line, i) => (i === index ? { ...line, ...patch } : line)))
  }

  const addLine = () => {
    setLines((prev) =>
      prev.length >= MAX_WORKLOAD_LINES
        ? prev
        : [...prev, makeLine(assumptions, makeId('line'))],
    )
    if (lines.length >= MAX_WORKLOAD_LINES) {
      setError(`You can have at most ${MAX_WORKLOAD_LINES} workload lines.`)
    }
  }

  const removeLine = (index: number) => {
    setLines((prev) => (prev.length <= 1 ? prev : prev.filter((_, i) => i !== index)))
  }

  const loadExample = () => {
    setLines([
      {
        id: makeId('example'),
        taskType: 'chat',
        currentModelId: 'gpt-6.3-astra',
        requestsPerMonth: 40000,
        inputTokensPerRequest: 1200,
        outputTokensPerRequest: 300,
        requiredQuality: 'mid',
        cacheablePrefixPct: 0.6,
        batchEligiblePct: 0,
        routablePct: 0.3,
      },
      {
        id: makeId('example'),
        taskType: 'classification',
        currentModelId: 'gpt-6.3-astra',
        requestsPerMonth: 200000,
        inputTokensPerRequest: 400,
        outputTokensPerRequest: 20,
        requiredQuality: 'cheap',
        cacheablePrefixPct: 0.2,
        batchEligiblePct: 0.9,
        routablePct: 0.5,
      },
    ])
    setError(null)
  }

  const extractWithAI = async () => {
    if (!aiText.trim() || aiLoading) return
    setAiLoading(true)
    setAiError(null)
    setAiMessage(null)
    try {
      const res = await fetch('/api/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: aiText }),
      })
      const data = (await res.json().catch(() => null)) as
        | { lines?: AIParseLine[]; error?: string }
        | null
      if (!res.ok || !data?.lines) {
        setAiError(
          data?.error || 'AI intake is not available right now. Use the manual form below.',
        )
        return
      }
      setReviewLines(aiLinesToWorkload(data.lines))
      setAiMessage('AI extracted the workload below. Review and edit the fields before adding it.')
    } catch {
      setAiError('Could not reach the AI intake service. Use the manual form below.')
    } finally {
      setAiLoading(false)
    }
  }

  const acceptReview = () => {
    if (!reviewLines) return
    if (lines.length + reviewLines.length > MAX_WORKLOAD_LINES) {
      setError(
        `You can have at most ${MAX_WORKLOAD_LINES} workload lines. Remove a line before adding more.`,
      )
      return
    }
    setLines((prev) => [...prev, ...reviewLines])
    setReviewLines(null)
    setAiText('')
    setAiMessage('Added to the workload. Review the full form below, then calculate savings.')
  }

  const discardReview = () => {
    setReviewLines(null)
    setAiMessage(null)
  }

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const { WorkloadSchema } = await import('@/lib/schema')
    const parsed = WorkloadSchema.safeParse(lines)
    if (!parsed.success) {
      const issue = parsed.error.issues[0]
      setError(`${issue.path.join('.') || 'workload'}: ${issue.message}`)
      return
    }
    setError(null)
    router.push(buildShareUrl(parsed.data, assumptions))
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <header className="mb-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-lg font-bold text-white">
              M
            </div>
            <span className="text-xl font-bold tracking-tight text-slate-900">Meterline</span>
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
              LLM Cost Optimizer
            </span>
          </div>
          <h1 className="mt-6 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Find out what your LLM workload should cost
          </h1>
          <p className="mt-2 max-w-2xl text-slate-600">
            Describe your API usage. Get a deterministic monthly cost breakdown, the cheaper models
            that still meet your quality bar, and the savings from caching, batch pricing, routing,
            and committed capacity.
          </p>
        </header>

        <section className="mb-8 rounded-xl border border-indigo-100 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-slate-900">Plain-English intake (optional)</h2>
            <span className="text-xs text-slate-500">AI is used only to fill the form. The math is deterministic code.</span>
          </div>
          <label className="mt-3 block text-sm font-medium text-slate-700" htmlFor="ai-text">
            Describe your workload
          </label>
          <textarea
            id="ai-text"
            value={aiText}
            maxLength={MAX_INTAKE_CHARS}
            onChange={(e) => setAiText(e.target.value)}
            rows={4}
            placeholder="Example: We run a support bot on GPT-6.3 Astra, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets."
            className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={extractWithAI}
              disabled={aiLoading || aiText.trim().length === 0}
              className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {aiLoading ? 'Extracting…' : 'Extract with AI'}
            </button>
            <span className="text-xs text-slate-500">
              {aiText.length}/{MAX_INTAKE_CHARS} characters. You can always fill the form manually.
            </span>
          </div>
          {aiError && (
            <p role="status" className="mt-3 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
              {aiError}
            </p>
          )}
          {aiMessage && (
            <p role="status" className="mt-3 rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
              {aiMessage}
            </p>
          )}

          {reviewLines && (
            <div className="mt-4 rounded-lg border border-indigo-200 bg-indigo-50/40 p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900">
                  Review extracted lines before adding
                </h3>
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                  Values inferred by AI — check them
                </span>
              </div>
              <div className="space-y-4">
                {reviewLines.map((line, index) => (
                  <div key={line.id ?? index} className="rounded-lg border border-slate-200 bg-white p-4">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Extracted line {index + 1}
                    </p>
                    <LineFields
                      line={line}
                      idPrefix={`review-${index}`}
                      onChange={(patch) =>
                        setReviewLines((prev) =>
                          prev
                            ? prev.map((l, i) => (i === index ? { ...l, ...patch } : l))
                            : prev,
                        )
                      }
                    />
                  </div>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={acceptReview}
                  disabled={lines.length + (reviewLines?.length ?? 0) > MAX_WORKLOAD_LINES}
                  className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Add to workload
                </button>
                <button
                  type="button"
                  onClick={discardReview}
                  className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Discard
                </button>
              </div>
            </div>
          )}
        </section>

        <form onSubmit={onSubmit}>
          <div className="space-y-6">
            {lines.map((line, index) => (
              <fieldset
                key={line.id ?? index}
                className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <legend className="flex w-full items-center justify-between gap-4 px-1 text-base font-semibold text-slate-900">
                  <span>Workload line {index + 1}</span>
                  <button
                    type="button"
                    onClick={() => removeLine(index)}
                    disabled={lines.length <= 1}
                    className="text-sm font-medium text-rose-600 hover:text-rose-800 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Remove
                  </button>
                </legend>
                <div className="mt-4">
                  <LineFields
                    line={line}
                    idPrefix={`line-${index}`}
                    onChange={(patch) => updateLine(index, patch)}
                  />
                </div>
              </fieldset>
            ))}

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={addLine}
                disabled={lines.length >= MAX_WORKLOAD_LINES}
                className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                + Add workload line
              </button>
              <button
                type="button"
                onClick={loadExample}
                className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Load example workload
              </button>
            </div>

            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-base font-semibold text-slate-900">Assumptions</h2>
              <p className="mt-1 text-sm text-slate-600">
                These defaults are visible and editable. You can also change them on the results page.
              </p>
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-4">
                <label className={labelClass} htmlFor="assumption-cache-hit">
                  Cache hit rate (%)
                  <input
                    id="assumption-cache-hit"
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
                <label className={labelClass} htmlFor="assumption-committed">
                  Committed capacity discount (%)
                  <input
                    id="assumption-committed"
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
                <label className={labelClass} htmlFor="assumption-routable">
                  Default routable share for new lines (%)
                  <input
                    id="assumption-routable"
                    type="number"
                    min={0}
                    max={100}
                    step={1}
                    value={toPercent(assumptions.routablePctDefault)}
                    onChange={(e) =>
                      setAssumptions((prev) => ({
                        ...prev,
                        routablePctDefault: fromPercent(e.target.value),
                      }))
                    }
                    className={inputClass}
                  />
                </label>
                <label className={labelClass} htmlFor="assumption-batch">
                  Default batch-eligible share for new lines (%)
                  <input
                    id="assumption-batch"
                    type="number"
                    min={0}
                    max={100}
                    step={1}
                    value={toPercent(assumptions.batchEligiblePctDefault)}
                    onChange={(e) =>
                      setAssumptions((prev) => ({
                        ...prev,
                        batchEligiblePctDefault: fromPercent(e.target.value),
                      }))
                    }
                    className={inputClass}
                  />
                </label>
              </div>
            </section>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="submit"
                className="rounded-md bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
              >
                Calculate savings
              </button>
            </div>
            {error && (
              <p role="alert" className="rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {error}
              </p>
            )}
          </div>
        </form>

        <footer className="mt-12 border-t border-slate-200 pt-6 text-xs text-slate-500">
          Meterline is a fictional company for this assignment. Prices are list prices from official
          provider pages. See docs/PRICING_SOURCES.md.
        </footer>
      </div>
    </div>
  )
}
