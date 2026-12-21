import { ArrowRight, ReceiptText } from 'lucide-react'
import { Link } from 'react-router'
import type { StoredCategory, StoredExpense } from '../../hooks/useData'
import { formatDayHeading } from '../../lib/dates'
import { useUiStore } from '../../store/uiStore'
import { ExpenseCard } from '../expenses/ExpenseCard'
import { Button } from '../ui/Button'
import { Card, CardHeader } from '../ui/Card'
import { EmptyState } from '../ui/EmptyState'
import { ListSkeleton } from '../ui/Skeleton'

interface RecentTransactionsProps {
  expenses: StoredExpense[] | undefined
  categoriesById: Map<number, StoredCategory>
  currency: string
}

export function RecentTransactions({ expenses, categoriesById, currency }: RecentTransactionsProps) {
  const openAddExpense = useUiStore((s) => s.openAddExpense)

  return (
    <Card as="section" aria-labelledby="recent-title">
      <CardHeader
        id="recent-title"
        title="Recent transactions"
        action={
          expenses && expenses.length > 0 ? (
            <Link
              to="/expenses"
              className="-my-1 inline-flex h-8 items-center pointer-coarse:h-11 gap-1 rounded-control px-2 text-xs font-medium text-muted transition-colors hover:bg-elevated hover:text-ink"
            >
              View all <ArrowRight aria-hidden="true" className="size-3.5" />
            </Link>
          ) : null
        }
      />
      {expenses === undefined ? (
        <ListSkeleton rows={4} label="Loading recent transactions" />
      ) : expenses.length === 0 ? (
        <EmptyState
          icon={ReceiptText}
          title="No transactions yet"
          description="Your latest expenses will show up here."
          action={<Button onClick={openAddExpense}>Add your first expense</Button>}
          className="py-8"
        />
      ) : (
        <ul className="-mx-2 divide-y divide-line/60 sm:-mx-3">
          {expenses.map((expense) => (
            <li key={expense.id}>
              <ExpenseCard
                expense={expense}
                category={categoriesById.get(expense.categoryId)}
                currency={currency}
                showDate={formatDayHeading(expense.date)}
              />
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
