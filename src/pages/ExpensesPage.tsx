import { useDeferredValue, useMemo } from 'react'
import { Plus, ReceiptText, SearchX } from 'lucide-react'
import { ExpenseList } from '../components/expenses/ExpenseList'
import { SearchFilterBar } from '../components/expenses/SearchFilterBar'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { MonthSwitcher } from '../components/ui/MonthSwitcher'
import { PageHeader } from '../components/ui/PageHeader'
import { ListSkeleton } from '../components/ui/Skeleton'
import {
  useAllExpenses,
  useCategories,
  useCategoryMap,
  useStoredCurrency,
  useExpenseCount,
  useExpensesInMonth,
} from '../hooks/useData'
import { formatMonthLabel } from '../lib/dates'
import { filterExpenses, groupByDate, hasActiveFilters } from '../lib/filters'
import { formatMinor } from '../lib/money'
import { useUiStore } from '../store/uiStore'

export default function ExpensesPage() {
  const month = useUiStore((s) => s.selectedMonth)
  const setMonth = useUiStore((s) => s.setSelectedMonth)
  const filters = useUiStore((s) => s.expenseFilters)
  const clearFilters = useUiStore((s) => s.clearExpenseFilters)
  const openAddExpense = useUiStore((s) => s.openAddExpense)

  // The search box updates instantly; the (possibly large) result list renders
  // from a deferred copy in an interruptible background render, so typing never
  // waits for thousands of rows. Measured with 10,000 expenses.
  const deferredFilters = useDeferredValue(filters)
  const isStale = deferredFilters !== filters

  // A text search looks across every month; otherwise show the selected month.
  const searchingAllMonths = deferredFilters.query.trim() !== ''
  const monthExpenses = useExpensesInMonth(month)
  const allExpenses = useAllExpenses(searchingAllMonths)
  const totalCount = useExpenseCount()
  const categories = useCategories()
  const categoriesById = useCategoryMap(categories)
  const storedCurrency = useStoredCurrency()
  const currency = storedCurrency ?? ''

  const source = searchingAllMonths ? allExpenses : monthExpenses
  const loading = source === undefined || categories === undefined || totalCount === undefined || storedCurrency === undefined
  const visible = useMemo(
    () => (loading || source === undefined ? [] : filterExpenses(source, deferredFilters, categoriesById)),
    [loading, source, deferredFilters, categoriesById],
  )
  const groups = useMemo(() => groupByDate(visible), [visible])
  const visibleTotal = visible.reduce((sum, e) => sum + e.amountMinor, 0)

  const addButton = (
    <Button onClick={openAddExpense} leadingIcon={<Plus aria-hidden="true" className="size-4" />}>
      Add expense
    </Button>
  )

  return (
    <>
      <title>Expenses · Ledgerly</title>
      <PageHeader title="Expenses" description="Every transaction, grouped by day." actions={<div className="hidden sm:block lg:hidden">{addButton}</div>} />

      {/* Fixed-height rows that render from the first paint, so nothing jumps when data arrives. */}
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
        {searchingAllMonths ? (
          <p className="text-sm text-muted">Searching all months</p>
        ) : (
          <MonthSwitcher month={month} onChange={setMonth} />
        )}
        <p className="min-h-5 text-sm text-muted" aria-live="polite">
          {!loading && visible.length > 0 ? (
            <>
              {visible.length} {visible.length === 1 ? 'expense' : 'expenses'} ·{' '}
              <span className="tabular font-semibold text-ink">{formatMinor(visibleTotal, currency)}</span>
            </>
          ) : null}
        </p>
      </div>

      <div className="mb-4">
        <SearchFilterBar categories={categories ?? []} />
      </div>

      <Card padded={false} aria-busy={isStale} className={`p-2 transition-opacity sm:p-3 ${isStale ? 'opacity-60' : ''}`}>
        {loading ? (
          <div className="p-3">
            <ListSkeleton label="Loading expenses" />
          </div>
        ) : totalCount === 0 ? (
          <EmptyState
            icon={ReceiptText}
            title="No expenses yet"
            description="Add your first expense to start tracking. Everything is saved on this device and works offline."
            action={addButton}
          />
        ) : visible.length === 0 && hasActiveFilters(deferredFilters) ? (
          <EmptyState
            icon={SearchX}
            title="No matching expenses"
            description={searchingAllMonths ? 'Nothing matches your search in any month.' : `Nothing matches in ${formatMonthLabel(month)}.`}
            action={
              <Button variant="secondary" onClick={clearFilters}>
                Clear filters
              </Button>
            }
          />
        ) : visible.length === 0 ? (
          <EmptyState
            icon={ReceiptText}
            title={`Nothing recorded in ${formatMonthLabel(month)}`}
            description="Expenses you add for this month will appear here."
            action={addButton}
          />
        ) : (
          <ExpenseList
            key={`${month}|${deferredFilters.query}|${deferredFilters.categoryId ?? ''}`}
            groups={groups}
            categoriesById={categoriesById}
            currency={currency}
          />
        )}
      </Card>
    </>
  )
}
