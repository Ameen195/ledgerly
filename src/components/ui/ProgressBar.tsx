import { cn } from '../../lib/cn'

interface ProgressBarProps {
  /** 0..1; values above 1 are drawn full. */
  value: number
  /** Accessible name, e.g. "December budget used". */
  label: string
  /** Spoken value, e.g. "85% used, ₹1,500 left". */
  valueText: string
  tone?: 'accent' | 'success' | 'warning' | 'danger'
  className?: string
  /** Fill from empty when the bar first appears. */
  animateIn?: boolean
}

/** Accessible progress bar: screen readers get the name and a readable value. */
export function ProgressBar({ value, label, valueText, tone = 'accent', className, animateIn = false }: ProgressBarProps) {
  const percent = Math.round(Math.min(Math.max(value, 0), 1) * 100)
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      aria-valuetext={valueText}
      className={cn('h-2.5 w-full overflow-hidden rounded-full bg-elevated dark:bg-line', className)}
    >
      <div
        className={cn(
          'h-full rounded-full transition-[width] duration-500 ease-out-soft',
          animateIn && 'fill-in',
          tone === 'accent' && 'bg-accent',
          tone === 'success' && 'bg-success',
          tone === 'warning' && 'bg-warning-fill',
          tone === 'danger' && 'bg-danger',
        )}
        style={{ width: `${percent}%` }}
      />
    </div>
  )
}
