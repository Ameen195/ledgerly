import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import type { StoredCategory, StoredExpense } from '../../hooks/useData'
import { formatDayHeading } from '../../lib/dates'
import { ExpenseCard } from '../expenses/ExpenseCard'
import { CardHeader } from '../ui/Card'
import { DashboardCard } from './DashboardCard'

interface RecentTransactionsProps {
  /** Newest first; the page leaves the card out when there are none. */
  expenses: StoredExpense[]
  categoriesById: Map<number, StoredCategory>
  currency: string
}

export function RecentTransactions({ expenses, categoriesById, currency }: RecentTransactionsProps) {
  return (
    <DashboardCard labelledBy="recent-title">
      <CardHeader
        id="recent-title"
        title="Recent transactions"
        action={
          <Link
            to="/expenses"
            className="-my-1 -mr-2 inline-flex h-8 shrink-0 items-center gap-1 rounded-control px-2 text-[13px] font-medium text-muted transition-colors hover:bg-elevated hover:text-ink pointer-coarse:h-11"
          >
            View all <ArrowRight aria-hidden="true" className="size-3.5" />
          </Link>
        }
      />
      <ul className="-mx-2 space-y-0.5 sm:-mx-3">
          {expenses.map((expense) => (
            <li key={expense.id}>
              <ExpenseCard
                expense={expense}
                category={categoriesById.get(expense.categoryId)}
                currency={currency}
                showDate={formatDayHeading(expense.date)}
                compact
              />
            </li>
          ))}
        </ul>
    </DashboardCard>
  )
}
