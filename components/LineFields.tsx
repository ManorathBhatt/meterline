'use client'

import { MODELS } from '@/lib/models'
import { TaskTypeSchema, QualityTierSchema, WorkloadLine } from '@/lib/schema'
import { fromPercent, toPercent } from '@/lib/percent'
import { inputClass, labelClass } from '@/components/formStyles'

const TASK_TYPES = TaskTypeSchema.options
const QUALITY_TIERS = QualityTierSchema.options

const QUALITY_LABELS: Record<WorkloadLine['requiredQuality'], string> = {
  frontier: 'Must stay frontier',
  mid: 'Good enough is fine',
  cheap: 'Cheapest that works',
}

interface LineFieldsProps {
  line: WorkloadLine
  onChange: (patch: Partial<WorkloadLine>) => void
  idPrefix: string
}

export default function LineFields({ line, onChange, idPrefix }: LineFieldsProps) {
  const id = (name: string) => `${idPrefix}-${name}`

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      <label className={labelClass} htmlFor={id('taskType')}>
        Task type
        <select
          id={id('taskType')}
          value={line.taskType}
          onChange={(e) => onChange({ taskType: e.target.value as WorkloadLine['taskType'] })}
          className={inputClass}
        >
          {TASK_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </label>

      <label className={labelClass} htmlFor={id('currentModelId')}>
        Current model
        <select
          id={id('currentModelId')}
          value={line.currentModelId}
          onChange={(e) => onChange({ currentModelId: e.target.value })}
          className={inputClass}
        >
          {MODELS.map((m) => (
            <option key={m.id} value={m.id}>
              {m.provider} — {m.displayName}
            </option>
          ))}
        </select>
      </label>

      <label className={labelClass} htmlFor={id('requiredQuality')}>
        Quality requirement
        <select
          id={id('requiredQuality')}
          value={line.requiredQuality}
          onChange={(e) =>
            onChange({ requiredQuality: e.target.value as WorkloadLine['requiredQuality'] })
          }
          className={inputClass}
        >
          {QUALITY_TIERS.map((q) => (
            <option key={q} value={q}>
              {QUALITY_LABELS[q]}
            </option>
          ))}
        </select>
      </label>

      <label className={labelClass} htmlFor={id('requestsPerMonth')}>
        Requests per month
        <input
          id={id('requestsPerMonth')}
          type="number"
          min={0}
          step={1}
          value={line.requestsPerMonth}
          onChange={(e) => onChange({ requestsPerMonth: Math.max(0, Math.floor(Number(e.target.value) || 0)) })}
          className={inputClass}
        />
      </label>

      <label className={labelClass} htmlFor={id('inputTokensPerRequest')}>
        Input tokens per request
        <input
          id={id('inputTokensPerRequest')}
          type="number"
          min={0}
          step={1}
          value={line.inputTokensPerRequest}
          onChange={(e) => onChange({ inputTokensPerRequest: Math.max(0, Number(e.target.value) || 0) })}
          className={inputClass}
        />
      </label>

      <label className={labelClass} htmlFor={id('outputTokensPerRequest')}>
        Output tokens per request
        <input
          id={id('outputTokensPerRequest')}
          type="number"
          min={0}
          step={1}
          value={line.outputTokensPerRequest}
          onChange={(e) => onChange({ outputTokensPerRequest: Math.max(0, Number(e.target.value) || 0) })}
          className={inputClass}
        />
      </label>

      <label className={labelClass} htmlFor={id('cacheablePrefixPct')}>
        Repeated prefix (% of input)
        <input
          id={id('cacheablePrefixPct')}
          type="number"
          min={0}
          max={100}
          step={1}
          value={toPercent(line.cacheablePrefixPct)}
          onChange={(e) => onChange({ cacheablePrefixPct: fromPercent(e.target.value) })}
          className={inputClass}
        />
      </label>

      <label className={labelClass} htmlFor={id('batchEligiblePct')}>
        Can wait up to 24h (% of requests)
        <input
          id={id('batchEligiblePct')}
          type="number"
          min={0}
          max={100}
          step={1}
          value={toPercent(line.batchEligiblePct)}
          onChange={(e) => onChange({ batchEligiblePct: fromPercent(e.target.value) })}
          className={inputClass}
        />
      </label>

      <label className={labelClass} htmlFor={id('routablePct')}>
        Simple enough to route (% of requests)
        <input
          id={id('routablePct')}
          type="number"
          min={0}
          max={100}
          step={1}
          value={toPercent(line.routablePct)}
          onChange={(e) => onChange({ routablePct: fromPercent(e.target.value) })}
          className={inputClass}
        />
      </label>
    </div>
  )
}
