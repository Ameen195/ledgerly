import { PiggyBank } from 'lucide-react'
import type { Budget } from '../../types/domain'
import { budgetStatus, dailyAllowance, projectMonthEnd, resolveBudget } from '../../lib/budget'
import { formatMonthLabel } from '../../lib/dates'
import { formatMinor, roundDownEstimate } from '../../lib/money'
import { useUiStore } from '../../store/uiStore'
import { Button } from '../ui/Button'
import { DashboardCard } from '../dashboard/DashboardCard'
import { CardHeader } from '../ui/Card'
import { BudgetBar, BudgetStatusChip } from './BudgetStatus'

interface BudgetProgressCardProps {
  month: string
  spentMinor: number
  budgets: Budget[]
  currency: string
}

/** Budget limit, progress and status, with the same rules and colours as the Dashboard hero. */
export function BudgetProgressCard({ month, spentMinor, budgets, currency }: BudgetProgressCardProps) {
  const openBudgetDialog = useUiStore((s) => s.openBudgetDialog)
  const monthName = formatMonthLabel(month).split(' ')[0]
  const titleId = `budget-${month}`

  const budget = resolveBudget(budgets, month)

  if (!budget) {
    return (
      <DashboardCard labelledBy={titleId}>
        <CardHeader id={titleId} title="Monthly budget" />
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-elevated text-muted">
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
      </DashboardCard>
    )
  }

  const { limitMinor } = budget
  const status = budgetStatus(spentMinor, limitMinor)
  const allowance = dailyAllowance(status.remainingMinor, month)
  const projection = projectMonthEnd(spentMinor, month)
  const showProjection = projection !== null && status.state !== 'over' && projection > limitMinor

  return (
    <DashboardCard labelledBy={titleId}>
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

      <p className="mb-3 text-sm text-muted">
        <span className="tabular text-xl font-semibold text-ink">{formatMinor(spentMinor, currency)}</span> of{' '}
        <span className="tabular">{formatMinor(limitMinor, currency)}</span>
      </p>

      <BudgetBar month={month} spentMinor={spentMinor} limitMinor={limitMinor} currency={currency} />

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted">
        <BudgetStatusChip month={month} spentMinor={spentMinor} limitMinor={limitMinor} />
        <span>
          <span className="tabular font-medium text-ink">{Math.round(status.ratio * 100)}%</span> used
        </span>
      </div>

      <div className="mt-4 space-y-1 border-t border-line pt-4 text-sm text-muted">
        <p>
          <span className="whitespace-nowrap">
            <span className="tabular font-medium text-ink">
              {formatMinor(status.state === 'over' ? status.overMinor : status.remainingMinor, currency)}
            </span>{' '}
            {status.state === 'over' ? 'over' : 'left'}
          </span>
          {allowance !== null ? (
            <>
              {' · '}
              <span className="whitespace-nowrap">
                <span className="tabular font-medium text-ink">{formatMinor(roundDownEstimate(allowance), currency)}</span>/day available
              </span>
            </>
          ) : null}
        </p>
        {showProjection ? (
          <p>
            At this pace you’ll spend about <span className="tabular font-medium text-ink">{formatMinor(roundDownEstimate(projection), currency)}</span> by
            month end.
          </p>
        ) : null}
      </div>
    </DashboardCard>
  )
}
