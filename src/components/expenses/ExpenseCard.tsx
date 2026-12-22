import type { StoredCategory, StoredExpense } from '../../hooks/useData'
import { UNKNOWN_CATEGORY_COLOR } from '../../lib/categoryColor'
import { cn } from '../../lib/cn'
import { formatMinor } from '../../lib/money'
import { transactionText } from '../../lib/transactionText'
import { useUiStore } from '../../store/uiStore'
import { CategoryIcon } from './CategoryIcon'

interface ExpenseCardProps {
  expense: StoredExpense
  category: StoredCategory | undefined
  currency: string
  /** Show the date under the title, for lists without day headings. */
  showDate?: boolean
  /** Slightly shorter rows, for short lists beside other cards. */
  compact?: boolean
}

/**
 * One transaction row. The whole row is a button that opens the edit dialog.
 * Its accessible name is its visible text (so voice-control users can say what
 * they see); hidden separators make it read as "Lunch, Food, ₹250, edit".
 */
export function ExpenseCard({ expense, category, currency, showDate = false, compact = false }: ExpenseCardProps) {
  const openEditExpense = useUiStore((s) => s.openEditExpense)
  const { title, subtitle } = transactionText(expense, category?.name ?? 'Unknown category', { showDate })
  const amount = formatMinor(expense.amountMinor, currency)

  return (
    <button
      type="button"
      onClick={() => openEditExpense(expense.id)}
      className={cn(
        'group flex w-full items-center gap-3 rounded-control px-2 text-left transition-colors duration-150 hover:bg-elevated sm:px-3',
        // The minimum is the height of a two-line row, so one-line rows match.
        compact ? 'py-2 leading-snug' : 'min-h-16.5 py-2.5',
      )}
    >
      <CategoryIcon icon={category?.icon ?? 'circle-ellipsis'} color={category?.color ?? UNKNOWN_CATEGORY_COLOR} />
      {/*
        `relative` on the text lines: the hidden commas are absolutely positioned,
        so after a long, truncated note they'd sit past the right edge and make
        the page scroll sideways. A positioned ancestor with overflow hidden
        (truncate) clips them.
      */}
      <span className="min-w-0 flex-1">
        <span className="relative block truncate text-[15px] font-medium text-ink">
          {title}
          <span className="sr-only">,</span>
        </span>
        {subtitle ? (
          <span className="relative block truncate text-[13px] text-muted">
            {subtitle}
            <span className="sr-only">,</span>
          </span>
        ) : null}
      </span>
      <span className="tabular relative shrink-0 text-[15px] font-medium text-ink">
        {amount}
        <span className="sr-only">,</span>
      </span>
      <span className="sr-only">edit</span>
    </button>
  )
}
