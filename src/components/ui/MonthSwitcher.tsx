import { ChevronLeft, ChevronRight } from 'lucide-react'
import { currentMonth, formatMonthLabel, shiftMonth } from '../../lib/dates'
import { buttonClasses } from './buttonStyles'

interface MonthSwitcherProps {
  month: string
  onChange: (month: string) => void
}

/** Previous / next month, plus a jump back to the current month. Future months are disabled. */
export function MonthSwitcher({ month, onChange }: MonthSwitcherProps) {
  const thisMonth = currentMonth()
  const isCurrent = month >= thisMonth
  const label = formatMonthLabel(month)

  return (
    <div className="flex items-center gap-1" role="group" aria-label="Choose month">
      <button
        type="button"
        onClick={() => onChange(shiftMonth(month, -1))}
        aria-label={`Previous month, ${formatMonthLabel(shiftMonth(month, -1))}`}
        className={buttonClasses('ghost', 'sm', 'size-9 px-0 pointer-coarse:size-11')}
      >
        <ChevronLeft aria-hidden="true" className="size-4" />
      </button>
      <p aria-live="polite" className="min-w-36 text-center text-sm font-semibold text-ink">
        {label}
      </p>
      <button
        type="button"
        onClick={() => onChange(shiftMonth(month, 1))}
        disabled={isCurrent}
        aria-label={`Next month, ${formatMonthLabel(shiftMonth(month, 1))}`}
        className={buttonClasses('ghost', 'sm', 'size-9 px-0 pointer-coarse:size-11')}
      >
        <ChevronRight aria-hidden="true" className="size-4" />
      </button>
      {!isCurrent ? (
        <button type="button" onClick={() => onChange(thisMonth)} className={buttonClasses('secondary', 'sm', 'ml-1')}>
          This month
        </button>
      ) : null}
    </div>
  )
}
