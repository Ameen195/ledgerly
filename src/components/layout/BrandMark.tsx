import { cn } from '../../lib/cn'

/**
 * In-app logo: an ink tile with stacked ledger lines. Gold is kept for actions
 * and data on screen; the gold version stays on the app icons. Decorative; pair
 * with visible text.
 */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn('size-8', className)} aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="var(--ink)" />
      <path d="M9 11h14M9 16h10M9 21h6" stroke="var(--surface)" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="22.5" cy="21" r="2.2" fill="var(--surface)" />
    </svg>
  )
}

export function Brand() {
  return (
    <span className="flex items-center gap-2.5">
      <BrandMark />
      <span className="text-[17px] font-semibold text-ink">Ledgerly</span>
    </span>
  )
}
