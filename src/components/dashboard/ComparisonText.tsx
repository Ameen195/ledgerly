import { CalendarDays } from 'lucide-react'
import { formatDayRange, formatMonthShort, shiftMonth } from '../../lib/dates'
import { elapsedDays, type MonthComparison } from '../../lib/summary'
import { ChangeBadge } from './ChangeBadge'

interface ComparisonTextProps {
  comparison: MonthComparison
  /** The month being compared with the one before it. */
  month: string
  currency: string
}

/**
 * Change against the same days of last month, or why there is nothing to
 * compare with. Shared by the Dashboard hero and Insights so they always agree.
 */
export function ComparisonText({ comparison, month, currency }: ComparisonTextProps) {
  const previousMonth = shiftMonth(month, -1)
  const previous = formatMonthShort(previousMonth)

  if (comparison.kind === 'change') {
    const { change, throughDay } = comparison
    return <ChangeBadge change={change} comparedTo={throughDay === null ? previous : formatDayRange(previousMonth, throughDay)} currency={currency} />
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
