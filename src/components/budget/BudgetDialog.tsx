import { useState, type FormEvent } from 'react'
import { removeBudget, saveBudget } from '../../db/repositories'
import { useBudgets, useCurrency } from '../../hooks/useData'
import { resolveBudget } from '../../lib/budget'
import { cn } from '../../lib/cn'
import { describeWriteError } from '../../lib/dbErrors'
import { formatMonthLabel } from '../../lib/dates'
import { currencySymbol, formatMinor, minorToDecimalString } from '../../lib/money'
import { validateBudgetAmount } from '../../lib/validation'
import { toast } from '../../store/toastStore'
import { useUiStore } from '../../store/uiStore'
import { DEFAULT_BUDGET_KEY, type Budget } from '../../types/domain'
import { Button } from '../ui/Button'
import { Dialog } from '../ui/Dialog'
import { Field } from '../ui/Field'
import { controlClasses } from '../ui/formStyles'
import { ListSkeleton } from '../ui/Skeleton'

/** Set, change or remove the budget for a month or for every month. Mounted once in the shell. */
export function BudgetDialog() {
  const month = useUiStore((s) => s.budgetDialogMonth)
  const close = useUiStore((s) => s.closeBudgetDialog)
  const budgets = useBudgets()

  return (
    <Dialog open={month !== null} onClose={close} title="Monthly budget" closeOnBackdrop={false}>
      {month === null ? null : budgets === undefined ? (
        <ListSkeleton rows={2} label="Loading budget" />
      ) : (
        <BudgetForm key={month} month={month} budgets={budgets} onDone={close} />
      )}
    </Dialog>
  )
}

type Scope = 'every' | 'month'

function BudgetForm({ month, budgets, onDone }: { month: string; budgets: Budget[]; onDone: () => void }) {
  const currency = useCurrency()
  const current = resolveBudget(budgets, month)
  const monthLabel = formatMonthLabel(month)
  const hasMonthOverride = budgets.some((b) => b.month === month)

  const [scope, setScope] = useState<Scope>(current?.source === 'month' ? 'month' : 'every')
  const [amount, setAmount] = useState(current ? minorToDecimalString(current.limitMinor) : '')
  const [error, setError] = useState<string>()
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const parsed = validateBudgetAmount(amount)
    if (!parsed.ok) {
      setError(parsed.error)
      return
    }
    setSaving(true)
    try {
      await saveBudget(scope, month, parsed.value)
      toast.success(`Budget set to ${formatMinor(parsed.value, currency)}${scope === 'every' ? ' per month' : ` for ${monthLabel}`}`)
      onDone()
    } catch (err) {
      toast.error(describeWriteError(err))
    } finally {
      setSaving(false)
    }
  }

  const handleRemove = async () => {
    if (!current) return
    setSaving(true)
    try {
      await removeBudget(current.source === 'month' ? month : DEFAULT_BUDGET_KEY)
      toast.success(current.source === 'month' ? `${monthLabel} budget removed` : 'Monthly budget removed')
      onDone()
    } catch (err) {
      toast.error(describeWriteError(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-5">
      <Field label="Budget limit" error={error} hint="You’ll get a heads-up at 80% and when you go over.">
        {(control) => (
          <div className="relative">
            <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 grid w-11 place-items-center text-lg text-muted">
              {currencySymbol(currency)}
            </span>
            <input
              {...control}
              type="text"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0.00"
              autoFocus
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value)
                setError(undefined)
              }}
              className={controlClasses(Boolean(error), 'tabular h-14 pl-11 text-2xl font-semibold tracking-tight')}
            />
          </div>
        )}
      </Field>

      <fieldset>
        <legend className="mb-1.5 text-sm font-medium text-ink">Applies to</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {(
            [
              ['every', 'Every month', 'Your default monthly budget'],
              ['month', `${monthLabel} only`, 'Overrides the default for this month'],
            ] as const
          ).map(([value, title, description]) => (
            <label
              key={value}
              className={cn(
                'flex cursor-pointer items-start gap-3 rounded-control border p-3 transition-colors',
                'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent',
                scope === value ? 'border-accent bg-accent-soft' : 'border-line hover:border-line-strong',
              )}
            >
              <input
                type="radio"
                name="budget-scope"
                value={value}
                checked={scope === value}
                onChange={() => setScope(value)}
                className="mt-1 size-4 accent-[var(--accent)]"
              />
              <span>
                <span className="block text-sm font-medium text-ink">{title}</span>
                <span className="block text-xs text-muted">{description}</span>
              </span>
            </label>
          ))}
        </div>
        {scope === 'every' && hasMonthOverride ? (
          <p className="mt-2 text-xs text-muted">{monthLabel} currently has its own budget; saving replaces it with this one.</p>
        ) : null}
      </fieldset>

      <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:items-center">
        {current ? (
          <Button variant="ghost" className="text-danger hover:bg-danger-soft hover:text-danger sm:mr-auto" onClick={handleRemove} disabled={saving}>
            {current.source === 'month' ? `Remove ${monthLabel.split(' ')[0]} budget` : 'Remove budget'}
          </Button>
        ) : null}
        <div className="flex flex-col-reverse gap-2 sm:ml-auto sm:flex-row">
          <Button variant="secondary" onClick={onDone} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving} aria-busy={saving}>
            {saving ? 'Saving…' : 'Save budget'}
          </Button>
        </div>
      </div>
    </form>
  )
}
