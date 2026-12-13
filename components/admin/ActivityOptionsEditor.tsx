'use client'
import type { ActivityOption, PrivateActivityPricing } from '@/lib/activities/schema'
import s from './TrekBuilder.module.css'

const numeric = (value: string) => (value === '' ? null : Number(value))

interface ActivityOptionsEditorProps {
  options: ActivityOption[]
  costs: PrivateActivityPricing
  savedKeys: string[]
  onChange: (options: ActivityOption[], costs: PrivateActivityPricing) => void
}

export default function ActivityOptionsEditor({
  options,
  costs,
  savedKeys,
  onChange,
}: ActivityOptionsEditorProps) {
  const update = (index: number, patch: Partial<ActivityOption>) => {
    onChange(
      options.map((o, i) => (i === index ? { ...o, ...patch } : o)),
      costs,
    )
  }

  return (
    <>
      <h3>Activity package options</h3>
      <p className={s.muted}>
        Create standalone variants (e.g. Standard Slot, With GoPro Video, Extended Distance). Saved option keys stay locked to preserve booking history; mark them draft to retire.
      </p>

      {options.map((option, i) => {
        const net = costs.find(c => c.optionKey === option.key)?.operatorNetRate ?? null
        const margin = net !== null && option.sellingPrice !== null ? option.sellingPrice - net : null

        return (
          <fieldset className={s.group} key={option.key}>
            <legend>
              Option {i + 1} · {option.label || 'New variant'}
            </legend>

            {!savedKeys.includes(option.key) && (
              <button
                type="button"
                className={s.remove}
                onClick={() =>
                  onChange(
                    options.filter((_, n) => n !== i),
                    costs.filter(c => c.optionKey !== option.key),
                  )
                }
              >
                Remove unsaved option
              </button>
            )}

            <label>
              Option label
              <input value={option.label} onChange={e => update(i, { label: e.target.value })} />
            </label>
            <small>Stable key: {option.key}</small>

            <label>
              Short summary (shown inside booking radio card)
              <input value={option.summary} onChange={e => update(i, { summary: e.target.value })} placeholder="e.g. 1–2 hours · Beginner" />
            </label>

            <label>
              Option visibility
              <select
                value={option.status}
                onChange={e => update(i, { status: e.target.value as ActivityOption['status'] })}
              >
                <option value="draft">Draft / retired</option>
                <option value="published">Public after activity publication</option>
              </select>
            </label>

            <label>
              Public selling price / person (INR)
              <input
                type="number"
                min={1}
                value={option.sellingPrice ?? ''}
                onChange={e => update(i, { sellingPrice: numeric(e.target.value), priceVerified: false })}
              />
            </label>

            <label className={s.checkbox}>
              <input
                type="checkbox"
                checked={option.priceVerified}
                disabled={option.sellingPrice === null}
                onChange={e => update(i, { priceVerified: e.target.checked })}
              />
              This public selling price is confirmed.
            </label>

            <div className={s.privateCommercial}>
              <strong>Private · Admin only</strong>
              <label>
                Operator net rate / person (INR)
                <input
                  type="number"
                  min={1}
                  value={net ?? ''}
                  onChange={e =>
                    onChange(options, [
                      ...costs.filter(c => c.optionKey !== option.key),
                      { optionKey: option.key, operatorNetRate: numeric(e.target.value) },
                    ])
                  }
                />
              </label>
              <p>
                Margin:{' '}
                {margin === null
                  ? 'Awaiting selling price and net rate'
                  : `₹${margin.toLocaleString('en-IN')} per person`}
              </p>
              <small>Operator net costs are never returned by public endpoints.</small>
            </div>

            <label>
              Option inclusions
              <textarea
                rows={3}
                value={option.inclusions.join('\n')}
                onChange={e => update(i, { inclusions: e.target.value.split('\n') })}
              />
              <small>One item per line</small>
            </label>
          </fieldset>
        )
      })}

      <button
        type="button"
        className={s.secondary}
        onClick={() =>
          onChange(
            [
              ...options,
              {
                key: `opt-${crypto.randomUUID().slice(0, 8)}`,
                label: '',
                summary: '',
                status: 'draft',
                sellingPrice: null,
                priceVerified: false,
                inclusions: [],
              },
            ],
            costs,
          )
        }
      >
        + Add activity option
      </button>
    </>
  )
}
