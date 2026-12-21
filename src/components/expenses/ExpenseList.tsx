import { useEffect, useRef, useState } from 'react'
import type { StoredCategory, StoredExpense } from '../../hooks/useData'
import { formatDayHeading } from '../../lib/dates'
import { takeWholeGroups, type DateGroup } from '../../lib/filters'
import { formatMinor } from '../../lib/money'
import { Button } from '../ui/Button'
import { ExpenseCard } from './ExpenseCard'

/** Rows rendered per batch. Keeps the page fast with thousands of matches (measured: 10,000 expenses). */
export const EXPENSE_BATCH_SIZE = 100

interface ExpenseListProps {
  /** Already grouped by day, newest first (see groupByDate). */
  groups: DateGroup<StoredExpense>[]
  categoriesById: Map<number, StoredCategory>
  currency: string
}

/**
 * Expenses grouped by day, each day with its subtotal. Long lists render in
 * batches of whole days with a "Show more" button. Give it a `key` that
 * changes with the month and filters so the batch size resets.
 */
export function ExpenseList({ groups, categoriesById, currency }: ExpenseListProps) {
  const [limit, setLimit] = useState(EXPENSE_BATCH_SIZE)
  const { shown, hiddenCount } = takeWholeGroups(groups, limit)
  const listRef = useRef<HTMLDivElement>(null)
  // After "Show more", focus moves to the first newly shown expense, so keyboard
  // and screen-reader users continue from there (the button may disappear).
  const focusIndex = useRef<number | null>(null)

  useEffect(() => {
    if (focusIndex.current === null) return
    listRef.current?.querySelectorAll<HTMLButtonElement>('li > button')[focusIndex.current]?.focus()
    focusIndex.current = null
  }, [limit])

  const showMore = () => {
    focusIndex.current = shown.reduce((n, group) => n + group.expenses.length, 0)
    setLimit((n) => n + EXPENSE_BATCH_SIZE)
  }

  return (
    <div ref={listRef} className="space-y-6">
      {shown.map((group) => {
        const headingId = `day-${group.date}`
        return (
          // content-visibility: off-screen days skip layout and paint until scrolled near
          // (still in the accessibility tree and found by Ctrl+F); the browser
          // remembers each day's real height once rendered.
          <section key={group.date} aria-labelledby={headingId} className="[contain-intrinsic-size:auto_300px] [content-visibility:auto]">
            <div className="mb-1 flex items-baseline justify-between gap-3 px-2 sm:px-3">
              <h2 id={headingId} className="text-xs font-semibold tracking-wide text-muted uppercase">
                {formatDayHeading(group.date)}
              </h2>
              <p className="tabular text-xs text-muted">
                <span className="sr-only">Day total: </span>
                {formatMinor(group.totalMinor, currency)}
              </p>
            </div>
            <ul className="divide-y divide-line/60">
              {group.expenses.map((expense) => (
                <li key={expense.id}>
                  <ExpenseCard expense={expense} category={categoriesById.get(expense.categoryId)} currency={currency} />
                </li>
              ))}
            </ul>
          </section>
        )
      })}
      {hiddenCount > 0 ? (
        <div className="flex justify-center pb-2">
          <Button variant="secondary" onClick={showMore}>
            Show more ({hiddenCount.toLocaleString('en-IN')} older)
          </Button>
        </div>
      ) : null}
    </div>
  )
}
