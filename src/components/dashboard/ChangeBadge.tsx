import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'
import { cn } from '../../lib/cn'
import { formatMinor } from '../../lib/money'
import type { Change } from '../../lib/summary'

interface ChangeBadgeProps {
  change: Change
  comparedTo: string
  currency: string
}

/**
 * Month-over-month change. For spending, "up" is the cautionary direction,
 * so it uses the warning colour; spending less uses the success colour.
 */
export function ChangeBadge({ change, comparedTo, currency }: ChangeBadgeProps) {
  const Icon = change.direction === 'up' ? ArrowUpRight : change.direction === 'down' ? ArrowDownRight : Minus
  const amount = formatMinor(Math.abs(change.deltaMinor), currency)
  const percent = change.ratio === null ? null : `${Math.round(Math.abs(change.ratio) * 100)}%`

  const text = change.direction === 'flat' ? 'Same as' : `${percent ?? amount} ${change.direction === 'up' ? 'more' : 'less'} than`

  return (
    <span
      className={cn(
        'inline-flex items-start gap-1 font-medium',
        change.direction === 'up' && 'text-warning',
        change.direction === 'down' && 'text-success',
        change.direction === 'flat' && 'text-muted',
      )}
    >
      {/* One line tall, so it stays beside the first line when the text wraps. */}
      <Icon aria-hidden="true" className="h-[1lh] w-3.5 shrink-0" strokeWidth={2.25} />
      <span>
        {text} <span className="whitespace-nowrap">{comparedTo}</span>
      </span>
    </span>
  )
}
