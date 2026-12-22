import { lazy, Suspense, useState } from 'react'
import { CategoryBreakdown } from '../components/dashboard/CategoryBreakdown'
import { DashboardCard } from '../components/dashboard/DashboardCard'
import { DashboardSkeleton } from '../components/dashboard/DashboardSkeleton'
import { HeroCard } from '../components/dashboard/HeroCard'
import { RecentTransactions } from '../components/dashboard/RecentTransactions'
import { SPARSE_LIMIT, SparseTip, StartCard } from '../components/dashboard/SparseData'
import { SpendingPaceCard } from '../components/dashboard/SpendingPaceCard'
import { BackupReminder } from '../components/data/BackupReminder'
import { CardHeader } from '../components/ui/Card'
import { PageHeader } from '../components/ui/PageHeader'
import {
  useBudgets,
  useCategories,
  useCategoryMap,
  useExpensesInMonth,
  useFirstExpenseDate,
  useRecentExpenses,
  useStoredCurrency,
  type StoredCategory,
  type StoredExpense,
} from '../hooks/useData'
import { useBackupState } from '../hooks/useDataTransfer'
import { resolveBudget } from '../lib/budget'
import { currentMonth, formatMonthLabel, shiftMonth } from '../lib/dates'
import { cn } from '../lib/cn'
import { compareWithPreviousMonth, sumMinor, totalsByCategory } from '../lib/summary'

// Only a few people import from here, so its code loads when it is first opened.
const ImportDialog = lazy(() => import('../components/data/ImportDialog').then((m) => ({ default: m.ImportDialog })))

export default function DashboardPage() {
  const month = currentMonth()
  const [importState, setImportState] = useState<'unused' | 'open' | 'closed'>('unused')

  const expenses = useExpensesInMonth(month)
  const previousExpenses = useExpensesInMonth(shiftMonth(month, -1))
  const firstExpenseDate = useFirstExpenseDate()
  const recent = useRecentExpenses(5)
  const categories = useCategories()
  const categoriesById = useCategoryMap(categories)
  const currency = useStoredCurrency()
  const budgets = useBudgets()
  const backup = useBackupState()

  const header = (
    <>
      <title>Dashboard · Ledgerly</title>
      <PageHeader title="Dashboard" description={formatMonthLabel(month)} />
    </>
  )

  // Everything below the header appears at once, when all of it is ready, so no
  // card or banner pushes already-visible content around (layout shift).
  if (
    expenses === undefined ||
    previousExpenses === undefined ||
    firstExpenseDate === undefined ||
    recent === undefined ||
    categories === undefined ||
    currency === undefined ||
    budgets === undefined ||
    backup === undefined
  ) {
    return (
      <>
        {header}
        <DashboardSkeleton />
      </>
    )
  }

  const spentMinor = sumMinor(expenses)
  const empty = expenses.length === 0
  const sparse = !empty && expenses.length <= SPARSE_LIMIT
  const openImport = () => setImportState('open')

  return (
    <>
      {header}
      {/*
        The hero spans the page; supporting cards sit below it.
        Below 1280px: one column, with recent transactions moved above the chart.
        From 1280px: chart (two thirds) beside recent, then categories, which
        share their row with a tip while there is little data.
      */}
      <div className="space-y-4 md:space-y-6">
        <HeroCard
          month={month}
          spentMinor={spentMinor}
          transactionCount={expenses.length}
          comparison={compareWithPreviousMonth({ month, currentMinor: spentMinor, previousExpenses, firstExpenseDate })}
          budgets={budgets}
          currency={currency}
        />
        <BackupReminder state={backup} />

        <div className="grid gap-4 md:gap-6 xl:grid-cols-3">
          <div className={cn('min-w-0', empty ? (recent.length > 0 ? 'xl:col-span-2' : 'xl:col-span-3') : 'order-2 xl:order-none xl:col-span-2')}>
            {empty ? (
              <StartCard month={month} hasHistory={firstExpenseDate !== null} onImport={openImport} />
            ) : (
              <SpendingPaceCard month={month} expenses={expenses} limitMinor={resolveBudget(budgets, month)?.limitMinor ?? null} currency={currency} />
            )}
          </div>
          {recent.length > 0 ? (
            <div className={cn('min-w-0', !empty && 'order-1 xl:order-none')}>
              <RecentTransactions expenses={recent} categoriesById={categoriesById} currency={currency} />
            </div>
          ) : null}
          {!empty ? (
            <div className={cn('order-3 min-w-0 xl:order-none', sparse ? 'xl:col-span-2' : 'xl:col-span-3')}>
              <CategoryOverviewCard expenses={expenses} categoriesById={categoriesById} currency={currency} />
            </div>
          ) : null}
          {sparse ? (
            <div className="order-4 min-w-0 xl:order-none">
              <SparseTip
                month={month}
                transactionCount={expenses.length}
                previousExpenses={previousExpenses}
                categoriesById={categoriesById}
                currency={currency}
                onImport={openImport}
              />
            </div>
          ) : null}
        </div>
      </div>

      {/* Lives here, not in the card that opens it: importing removes that card. */}
      {importState !== 'unused' ? (
        <Suspense fallback={null}>
          <ImportDialog open={importState === 'open'} onClose={() => setImportState('closed')} />
        </Suspense>
      ) : null}
    </>
  )
}

interface CategoryOverviewCardProps {
  expenses: StoredExpense[]
  categoriesById: Map<number, StoredCategory>
  currency: string
}

function CategoryOverviewCard({ expenses, categoriesById, currency }: CategoryOverviewCardProps) {
  return (
    <DashboardCard labelledBy="categories-title">
      <CardHeader id="categories-title" title="Where it went" description="Top categories this month" />
      <CategoryBreakdown
        totals={totalsByCategory(expenses)}
        categoriesById={categoriesById}
        totalMinor={sumMinor(expenses)}
        currency={currency}
        limit={6}
        donutSize={144}
        layout="overview"
      />
    </DashboardCard>
  )
}
