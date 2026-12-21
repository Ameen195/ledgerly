import { useLiveQuery } from 'dexie-react-hooks'
import { useId, useState } from 'react'
import { db } from '../../db/db'
import { setCurrency } from '../../db/repositories'
import { describeWriteError } from '../../lib/dbErrors'
import { CURRENCIES, currencyChangePreview, getCurrency } from '../../lib/money'
import { toast } from '../../store/toastStore'
import { Card, CardHeader } from '../ui/Card'
import { ConfirmDialog } from '../ui/ConfirmDialog'
import { controlClasses } from '../ui/formStyles'

const EXAMPLE_MINOR = 125050

/**
 * Display currency. Changing it never converts amounts: 125050 stays 125050
 * and is shown as $1,250.50 instead of ₹1,250.50. A dialog says so with the
 * user's own numbers before anything changes.
 */
export function CurrencySettings({ currency }: { currency: string }) {
  const selectId = useId()
  const hintId = useId()
  const [pending, setPending] = useState<string | null>(null)

  return (
    <Card as="section" aria-labelledby="currency-title">
      <CardHeader id="currency-title" title="Currency" description="How amounts are shown across the app." />
      <label htmlFor={selectId} className="mb-1.5 block text-sm font-medium text-ink">
        Display currency
      </label>
      <select
        id={selectId}
        aria-describedby={hintId}
        // Stays on the current currency until the change is confirmed.
        value={currency}
        onChange={(e) => {
          if (e.target.value !== currency) setPending(e.target.value)
        }}
        className={controlClasses(false, 'h-11 max-w-sm')}
      >
        {CURRENCIES.map((c) => (
          <option key={c.code} value={c.code}>
            {c.label} ({c.code})
          </option>
        ))}
      </select>
      <p id={hintId} className="mt-1.5 text-xs text-muted">
        Changing this does not convert amounts. Each amount keeps its number; only the symbol changes.
      </p>

      {pending ? <CurrencyChangeDialog from={currency} to={pending} onClose={() => setPending(null)} /> : null}
    </Card>
  )
}

function CurrencyChangeDialog({ from, to, onClose }: { from: string; to: string; onClose: () => void }) {
  const stats = useLiveQuery(async () => {
    let totalMinor = 0
    let count = 0
    await db.expenses.each((e) => {
      totalMinor += e.amountMinor
      count++
    })
    return { totalMinor, count, budgets: await db.budgets.count() }
  }, [])

  const rows = currencyChangePreview(stats && stats.count > 0 ? [EXAMPLE_MINOR, stats.totalMinor] : [EXAMPLE_MINOR], from, to)
  const toLabel = getCurrency(to).label

  const confirm = async () => {
    try {
      await setCurrency(to)
      toast.success(`Currency changed to ${toLabel}. Amounts were not converted.`)
      onClose()
    } catch (error) {
      toast.error(describeWriteError(error))
    }
  }

  return (
    <ConfirmDialog
      open
      tone="primary"
      title={`Show amounts in ${toLabel}?`}
      description="Ledgerly does not convert between currencies. Every amount keeps its number; only the symbol and formatting change."
      confirmLabel={`Change to ${to}`}
      onConfirm={confirm}
      onClose={onClose}
    >
      <table className="w-full text-sm">
        <caption className="sr-only">How amounts will look</caption>
        <thead className="text-left text-xs text-muted">
          <tr>
            <th scope="col" className="pb-1.5 font-medium">
              <span className="sr-only">Amount</span>
            </th>
            <th scope="col" className="pb-1.5 text-right font-medium">Now</th>
            <th scope="col" className="pb-1.5 text-right font-medium">After</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line border-y border-line">
          {rows.map((row, index) => (
            <tr key={index}>
              <th scope="row" className="py-2 pr-2 text-left font-normal text-muted">
                {index === 0 ? 'Example' : `Your ${stats?.count.toLocaleString('en-IN')} ${stats?.count === 1 ? 'expense' : 'expenses'}`}
              </th>
              <td className="tabular py-2 text-right whitespace-nowrap">{row.before}</td>
              <td className="tabular py-2 pl-3 text-right font-medium whitespace-nowrap">{row.after}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-xs text-muted">
        {stats && stats.budgets > 0 ? 'Budgets keep their numbers too. ' : ''}
        If you mean to record money in a different currency from now on, past amounts will still show in {to}. You can switch back at any time.
      </p>
    </ConfirmDialog>
  )
}
