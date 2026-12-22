import { CircleCheck, OctagonAlert, TriangleAlert, type LucideIcon } from 'lucide-react'
import { budgetHealth, budgetStatus, type BudgetHealth } from '../../lib/budget'
import { cn } from '../../lib/cn'
import { formatMonthLabel } from '../../lib/dates'
import { formatMinor } from '../../lib/money'
import { ProgressBar } from '../ui/ProgressBar'

/**
 * How a budget's state is shown, shared by the Dashboard hero and the Insights
 * budget card so the two can never disagree.
 */
const HEALTH: Record<BudgetHealth, { label: string; icon: LucideIcon; tone: 'success' | 'warning' | 'danger' }> = {
  'on-track': { label: 'On track', icon: CircleCheck, tone: 'success' },
  within: { label: 'Within budget', icon: CircleCheck, tone: 'success' },
  'near-limit': { label: 'Near limit', icon: TriangleAlert, tone: 'warning' },
  over: { label: 'Over budget', icon: OctagonAlert, tone: 'danger' },
}

const CHIP_COLORS = {
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
}

interface BudgetStatusProps {
  month: string
  spentMinor: number
  limitMinor: number
}

/** The state in words, with an icon, so it never depends on colour. */
export function BudgetStatusChip({ month, spentMinor, limitMinor }: BudgetStatusProps) {
  const { label, icon: Icon, tone } = HEALTH[budgetHealth(spentMinor, limitMinor, month)]
  return (
    <span className={cn('inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-[13px] font-medium', CHIP_COLORS[tone])}>
      <Icon aria-hidden="true" className="size-4 shrink-0" />
      {label}
    </span>
  )
}

/** Share of the budget used, in the colour of its state. */
export function BudgetBar({ month, spentMinor, limitMinor, currency }: BudgetStatusProps & { currency: string }) {
  const { state, ratio, remainingMinor, overMinor } = budgetStatus(spentMinor, limitMinor)
  const used = `${Math.round(ratio * 100)}% used`
  return (
    <ProgressBar
      className="h-3"
      animateIn
      value={ratio}
      tone={HEALTH[budgetHealth(spentMinor, limitMinor, month)].tone}
      label={`${formatMonthLabel(month).split(' ')[0]} budget used`}
      valueText={state === 'over' ? `${used}, ${formatMinor(overMinor, currency)} over budget` : `${used}, ${formatMinor(remainingMinor, currency)} left`}
    />
  )
}
