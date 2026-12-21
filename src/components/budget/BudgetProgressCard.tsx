import { CircleCheck, PiggyBank, TriangleAlert } from 'lucide-react'
import type { Budget } from '../../types/domain'
import { budgetStatus, dailyAllowance, projectMonthEnd, resolveBudget } from '../../lib/budget'
import { cn } from '../../lib/cn'
import { formatMonthLabel, todayIso } from '../../lib/dates'
import { formatMinor } from '../../lib/money'
import { useUiStore } from '../../store/uiStore'
import { Button } from '../ui/Button'
import { Card, CardHeader } from '../ui/Card'
import { ProgressBar } from '../ui/ProgressBar'
import { Skeleton } from '../ui/Skeleton'

interface BudgetProgressCardProps {
  month: string
  spentMinor: number | undefined
  budgets: Budget[] | undefined
  currency: string
}

/** Budget limit, progress bar, and a clear warning when close to or over the limit. */
export function BudgetProgressCard({ month, spentMinor, budgets, currency }: BudgetProgressCardProps) {
  const openBudgetDialog = useUiStore((s) => s.openBudgetDialog)
  const monthName = formatMonthLabel(month).split(' ')[0]
  const titleId = `budget-${month}`

  if (spentMinor === undefined || budgets === undefined) {
    return (
      <Card as="section" aria-labelledby={titleId}>
        <CardHeader id={titleId} title="Monthly budget" />
        <Skeleton className="h-6 w-40" />
        <Skeleton className="mt-4 h-2.5 w-full rounded-full" />
      </Card>
    )
  }

  const budget = resolveBudget(budgets, month)

  if (!budget) {
    return (
      <Card as="section" aria-labelledby={titleId}>
        <CardHeader id={titleId} title="Monthly budget" />
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
            <PiggyBank aria-hidden="true" className="size-5" strokeWidth={1.75} />
          </span>
          <div>
            <p className="text-sm font-medium text-ink">No budget set</p>
            <p className="mt-0.5 text-sm text-muted">Set a monthly limit and get a heads-up at 80% and when you go over.</p>
          </div>
        </div>
        <Button variant="secondary" className="mt-4 w-full" onClick={() => openBudgetDialog(month)}>
          Set a budget
        </Button>
      </Card>
    )
  }

  const status = budgetStatus(spentMinor, budget.limitMinor)
  const today = todayIso()
  const allowance = dailyAllowance(status.remainingMinor, month, today)
  const projection = projectMonthEnd(spentMinor, month, today)
  const percentUsed = Math.round(status.ratio * 100)
  const tone = status.state === 'over' ? 'danger' : status.state === 'warning' ? 'warning' : 'accent'

  return (
    <Card as="section" aria-labelledby={titleId}>
      <CardHeader
        id={titleId}
        title="Monthly budget"
        description={budget.source === 'default' ? 'Every month' : `${monthName} only`}
        action={
          <Button variant="ghost" size="sm" className="-my-1.5 -mr-2" onClick={() => openBudgetDialog(month)}>
            Edit
          </Button>
        }
      />

      <p className="text-sm text-muted">
        <span className="tabular text-xl font-semibold tracking-tight text-ink">{formatMinor(spentMinor, currency)}</span>{' '}
        of <span className="tabular">{formatMinor(budget.limitMinor, currency)}</span>
      </p>

      <ProgressBar
        className="mt-3"
        value={status.ratio}
        tone={tone}
        label={`${monthName} budget used`}
        valueText={
          status.state === 'over'
            ? `${percentUsed}% used, ${formatMinor(status.overMinor, currency)} over budget`
            : `${percentUsed}% used, ${formatMinor(status.remainingMinor, currency)} left`
        }
      />

      <div className="mt-2 flex justify-between text-xs text-muted">
        <span className="tabular">{percentUsed}% used</span>
        <span className="tabular">
          {status.state === 'over' ? `${formatMinor(status.overMinor, currency)} over` : `${formatMinor(status.remainingMinor, currency)} left`}
        </span>
      </div>

      {status.state !== 'ok' ? (
        <div
          role="status"
          className={cn(
            'mt-4 flex items-start gap-2.5 rounded-control px-3 py-2.5 text-sm',
            status.state === 'over' ? 'bg-danger-soft text-danger' : 'bg-warning-soft text-warning',
          )}
        >
          <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <p>
            {status.state === 'over'
              ? `You’re ${formatMinor(status.overMinor, currency)} over your ${monthName} budget.`
              : `Heads up: you’ve used ${percentUsed}% of your ${monthName} budget.`}
          </p>
        </div>
      ) : (
        <p className="mt-4 flex items-center gap-2 text-sm text-muted">
          <CircleCheck aria-hidden="true" className="size-4 shrink-0 text-success" />
          On track
          {allowance !== null ? (
            <>
              {' · '}
              <span className="tabular font-medium text-ink">{formatMinor(allowance, currency)}</span>/day available
            </>
          ) : null}
        </p>
      )}

      {projection !== null && status.state !== 'over' && projection > budget.limitMinor ? (
        <p className="mt-2 text-xs text-muted">
          At this pace you’ll spend about <span className="tabular font-medium text-ink">{formatMinor(projection, currency)}</span> by month end.
        </p>
      ) : null}
    </Card>
  )
}
