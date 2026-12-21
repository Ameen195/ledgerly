import type { StoredCategory, StoredExpense } from '../../hooks/useData'
import { formatMinor } from '../../lib/money'
import { useUiStore } from '../../store/uiStore'
import { CategoryIcon } from './CategoryIcon'

interface ExpenseCardProps {
  expense: StoredExpense
  category: StoredCategory | undefined
  currency: string
  /** Show the date under the title (for lists that aren't grouped by day). */
  showDate?: string
}

/**
 * One transaction row. The whole row is a button that opens the edit dialog.
 * Its accessible name is its visible text (so voice-control users can say what
 * they see); hidden separators make it read as "Lunch, Food, ₹250.00, edit".
 */
export function ExpenseCard({ expense, category, currency, showDate }: ExpenseCardProps) {
  const openEditExpense = useUiStore((s) => s.openEditExpense)
  const categoryName = category?.name ?? 'Unknown category'
  const title = expense.note || categoryName
  const amount = formatMinor(expense.amountMinor, currency)

  return (
    <button
      type="button"
      onClick={() => openEditExpense(expense.id)}
      className="group flex w-full items-center gap-3 rounded-control px-2 py-2.5 text-left transition-colors duration-150 hover:bg-elevated sm:px-3"
    >
      <CategoryIcon icon={category?.icon ?? 'circle-ellipsis'} color={category?.color ?? '#8A94A3'} />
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
        <span className="relative block truncate text-[13px] text-muted">
          {categoryName}
          {showDate ? ` · ${showDate}` : null}
          <span className="sr-only">,</span>
        </span>
      </span>
      <span className="tabular relative shrink-0 text-[15px] font-semibold text-ink">
        {amount}
        <span className="sr-only">,</span>
      </span>
      <span className="sr-only">edit</span>
    </button>
  )
}
