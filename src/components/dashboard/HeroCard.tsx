import { CalendarDays } from 'lucide-react'
import type { Budget } from '../../types/domain'
import { budgetStatus, dailyAllowance, resolveBudget } from '../../lib/budget'
import { cn } from '../../lib/cn'
import { elapsedDays, type MonthComparison } from '../../lib/summary'
import { formatMonthLabel, formatMonthShort, shiftMonth } from '../../lib/dates'
import { formatMinor, roundDownEstimate } from '../../lib/money'
import { useUiStore } from '../../store/uiStore'
import { BudgetBar, BudgetStatusChip } from '../budget/BudgetStatus'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { AnimatedAmount } from './AnimatedAmount'
import { ChangeBadge } from './ChangeBadge'

interface HeroCardProps {
  month: string
  spentMinor: number
  transactionCount: number
  comparison: MonthComparison
  budgets: Budget[]
  currency: string
}

/** The month at a glance: spent, how much of the budget that is, and what is left. */
export function HeroCard({ month, spentMinor, transactionCount, comparison, budgets, currency }: HeroCardProps) {
  const budget = resolveBudget(budgets, month)
  const monthName = formatMonthLabel(month).split(' ')[0]

  return (
    <Card as="section" padded={false} aria-labelledby="month-total-title" className="p-5 sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-6">
        <div className="min-w-0">
          <h2 id="month-total-title" className="text-sm font-medium text-muted">
            Spent in {monthName}
          </h2>
          <p className="tabular mt-2 text-[40px] leading-none font-semibold tracking-[-0.02em] text-ink sm:text-[56px]">
            <AnimatedAmount minor={spentMinor} currency={currency} />
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
            {/* With nothing spent yet, "100% less" would be true but meaningless. */}
            {transactionCount > 0 ? <ComparisonText comparison={comparison} month={month} currency={currency} /> : null}
            <span>
              <span className="tabular font-medium text-ink">{transactionCount}</span> {transactionCount === 1 ? 'transaction' : 'transactions'}
            </span>
          </div>
        </div>
        {budget ? <Remaining month={month} spentMinor={spentMinor} limitMinor={budget.limitMinor} currency={currency} /> : null}
      </div>

      {budget ? (
        <BudgetProgress month={month} spentMinor={spentMinor} limitMinor={budget.limitMinor} currency={currency} />
      ) : (
        <BudgetPrompt month={month} />
      )}
    </Card>
  )
}

/** Change against the same days of last month, or why there is nothing to compare with. */
function ComparisonText({ comparison, month, currency }: { comparison: MonthComparison; month: string; currency: string }) {
  const previous = formatMonthShort(shiftMonth(month, -1))

  if (comparison.kind === 'change') {
    const { throughDay } = comparison
    const comparedTo = throughDay === null ? previous : throughDay === 1 ? `1 ${previous}` : `1–${throughDay} ${previous}`
    return <ChangeBadge change={comparison.change} comparedTo={comparedTo} currency={currency} />
  }

  const text = {
    'first-month': 'First month tracked',
    'previous-empty': `Nothing recorded in ${previous}`,
    'previous-later': `Nothing spent by ${elapsedDays(month)} ${previous}`,
  }[comparison.kind]
  return (
    <span className="inline-flex items-center gap-1.5">
      <CalendarDays aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.75} />
      {text}
    </span>
  )
}

interface BudgetPartProps {
  month: string
  spentMinor: number
  limitMinor: number
  currency: string
}

function Remaining({ month, spentMinor, limitMinor, currency }: BudgetPartProps) {
  const status = budgetStatus(spentMinor, limitMinor)
  const allowance = dailyAllowance(status.remainingMinor, month)
  const over = status.state === 'over'

  return (
    <dl className="sm:text-right">
      <dt className="sr-only">{over ? 'Over budget by' : 'Left in budget'}</dt>
      <dd className={cn('tabular text-2xl font-semibold', over ? 'text-danger' : 'text-ink')}>
        {formatMinor(over ? status.overMinor : status.remainingMinor, currency)}{' '}
        <span className="text-base font-medium text-muted">{over ? 'over' : 'left'}</span>
      </dd>
      {allowance !== null ? (
        <>
          <dt className="sr-only">Available per day</dt>
          <dd className="mt-1 text-sm text-muted">
            <span className="tabular font-medium text-ink">{formatMinor(roundDownEstimate(allowance), currency)}</span>/day available
          </dd>
        </>
      ) : null}
    </dl>
  )
}

function BudgetProgress({ month, spentMinor, limitMinor, currency }: BudgetPartProps) {
  const openBudgetDialog = useUiStore((s) => s.openBudgetDialog)
  const percentUsed = Math.round(budgetStatus(spentMinor, limitMinor).ratio * 100)

  return (
    <div className="mt-6">
      <BudgetBar month={month} spentMinor={spentMinor} limitMinor={limitMinor} currency={currency} />
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted">
        <BudgetStatusChip month={month} spentMinor={spentMinor} limitMinor={limitMinor} />
        <span>
          <span className="tabular font-medium text-ink">{percentUsed}%</span> of <span className="tabular">{formatMinor(limitMinor, currency)}</span>
        </span>
        <Button variant="ghost" size="sm" className="-mr-3 ml-auto" onClick={() => openBudgetDialog(month)}>
          <span>
            Edit<span className="sr-only sm:not-sr-only"> budget</span>
          </span>
        </Button>
      </div>
    </div>
  )
}

function BudgetPrompt({ month }: { month: string }) {
  const openBudgetDialog = useUiStore((s) => s.openBudgetDialog)
  return (
    <div className="mt-6 flex flex-col gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-muted">Set a monthly budget to see what’s left and how much you can spend each day.</p>
      <Button variant="secondary" size="sm" className="self-start sm:self-auto" onClick={() => openBudgetDialog(month)}>
        Set a budget
      </Button>
    </div>
  )
}
