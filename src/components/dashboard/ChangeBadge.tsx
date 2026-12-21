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

  const visible =
    change.direction === 'flat' ? `Same as ${comparedTo}` : `${percent ?? amount} ${change.direction === 'up' ? 'more' : 'less'} than ${comparedTo}`

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium',
        change.direction === 'up' && 'bg-warning-soft text-warning',
        change.direction === 'down' && 'bg-success-soft text-success',
        change.direction === 'flat' && 'bg-elevated text-muted',
      )}
    >
      <Icon aria-hidden="true" className="size-3.5" strokeWidth={2.25} />
      {visible}
    </span>
  )
}
