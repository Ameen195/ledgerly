import { ChartColumnBig, PieChart as PieIcon, Plus } from 'lucide-react'
import { BudgetProgressCard } from '../components/budget/BudgetProgressCard'
import { BackupReminder } from '../components/data/BackupReminder'
import { ChartDataTable } from '../components/charts/ChartDataTable'
import { DailyBarChart } from '../components/charts/LazyCharts'
import { CategoryBreakdown } from '../components/dashboard/CategoryBreakdown'
import { ChangeBadge } from '../components/dashboard/ChangeBadge'
import { RecentTransactions } from '../components/dashboard/RecentTransactions'
import { Button } from '../components/ui/Button'
import { Card, CardHeader } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { PageHeader } from '../components/ui/PageHeader'
import { PageContentSkeleton, Skeleton } from '../components/ui/Skeleton'
import {
  useBudgets,
  useCategories,
  useCategoryMap,
  useExpensesInMonth,
  useRecentExpenses,
  useStoredCurrency,
  type StoredCategory,
  type StoredExpense,
} from '../hooks/useData'
import { useBackupState } from '../hooks/useDataTransfer'
import { currentMonth, formatMonthLabel, formatMonthShort, formatShortDate, shiftMonth, todayIso } from '../lib/dates'
import { formatMinor } from '../lib/money'
import { averagePerDay, compareTotals, dailyTotals, peakDay, sumMinor, totalsByCategory } from '../lib/summary'
import { useUiStore } from '../store/uiStore'

export default function DashboardPage() {
  const month = currentMonth()
  const openAddExpense = useUiStore((s) => s.openAddExpense)

  const expenses = useExpensesInMonth(month)
  const previousExpenses = useExpensesInMonth(shiftMonth(month, -1))
  const recent = useRecentExpenses(5)
  const categories = useCategories()
  const categoriesById = useCategoryMap(categories)
  const storedCurrency = useStoredCurrency()
  const budgets = useBudgets()
  const backup = useBackupState()

  const loaded = expenses !== undefined && previousExpenses !== undefined && categories !== undefined
  // Everything below the header appears at once, when all of it is ready, so no
  // card or banner pushes already-visible content around (layout shift).
  const ready = loaded && recent !== undefined && budgets !== undefined && backup !== undefined && storedCurrency !== undefined
  const currency = storedCurrency ?? ''

  return (
    <>
      <title>Dashboard · Ledgerly</title>
      <PageHeader
        title="Dashboard"
        description={formatMonthLabel(month)}
        actions={
          <div className="hidden sm:block">
            <Button onClick={openAddExpense} leadingIcon={<Plus aria-hidden="true" className="size-4" />}>
              Add expense
            </Button>
          </div>
        }
      />

      {!ready ? <PageContentSkeleton label="Loading your dashboard" /> : null}
      {ready ? <BackupReminder state={backup} /> : null}

      {/*
        Desktop: two independent columns, so cards of different heights leave no gaps.
        Equal widths up to 1280px; above that the main column takes two thirds (a
        third is too narrow for category names next to amounts at 1024px).
        Mobile: the column wrappers become `display: contents`, making every card a
        sibling in one flex column, and `order` puts them in priority order.
      */}
      {ready ? (
        <div className="flex flex-col gap-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-5 xl:grid-cols-3">
          <div className="contents lg:flex lg:flex-col lg:gap-5 xl:col-span-2">
            <div className="order-1 lg:order-none">
              <MonthTotalCard
                month={month}
                expenses={loaded ? expenses : undefined}
                previousExpenses={loaded ? previousExpenses : undefined}
                currency={currency}
              />
            </div>
            <div className="order-4 lg:order-none">
              <RecentTransactions expenses={recent} categoriesById={categoriesById} currency={currency} />
            </div>
          </div>
  
          <div className="contents lg:flex lg:flex-col lg:gap-5">
            <div className="order-2 lg:order-none">
              <BudgetProgressCard month={month} spentMinor={expenses ? sumMinor(expenses) : undefined} budgets={budgets} currency={currency} />
            </div>
            <div className="order-3 lg:order-none">
              <CategoryOverviewCard expenses={loaded ? expenses : undefined} categoriesById={categoriesById} currency={currency} />
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}

interface MonthTotalCardProps {
  month: string
  expenses: StoredExpense[] | undefined
  previousExpenses: StoredExpense[] | undefined
  currency: string
}

/** Month total, comparison with last month, and the daily trend chart. */
function MonthTotalCard({ month, expenses, previousExpenses, currency }: MonthTotalCardProps) {
  const openAddExpense = useUiStore((s) => s.openAddExpense)
  const today = todayIso()
  const previousMonth = shiftMonth(month, -1)
  const loading = expenses === undefined || previousExpenses === undefined
  const total = sumMinor(expenses ?? [])
  const change = compareTotals(total, sumMinor(previousExpenses ?? []))
  const days = dailyTotals(expenses ?? [], month)
  const peak = peakDay(days)

  return (
    <Card as="section" aria-labelledby="month-total-title">
      <h2 id="month-total-title" className="text-sm font-medium text-muted">
        Spent in {formatMonthLabel(month).split(' ')[0]}
      </h2>
      {loading ? (
        <Skeleton className="mt-2 h-10 w-48" />
      ) : (
        <p className="mt-1">
          <span className="ledger-rule tabular text-4xl font-medium text-ink sm:text-[44px] sm:tracking-[-0.02em]">
            {formatMinor(total, currency)}
          </span>
        </p>
      )}

      {!loading && total > 0 ? (
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted">
          <ChangeBadge change={change} comparedTo={formatMonthShort(previousMonth)} currency={currency} />
          <span>
            <span className="tabular font-medium text-ink">{formatMinor(averagePerDay(total, month, today), currency)}</span> per day
          </span>
          <span>
            <span className="tabular font-medium text-ink">{expenses.length}</span> {expenses.length === 1 ? 'transaction' : 'transactions'}
          </span>
        </div>
      ) : null}

      <div className="mt-6 border-t border-line pt-5">
        <h3 className="mb-3 text-sm font-medium text-ink">Daily spending</h3>
        {loading ? (
          <Skeleton className="h-[180px] w-full" />
        ) : total === 0 ? (
          <EmptyState
            icon={ChartColumnBig}
            title="No spending this month yet"
            description="Add an expense and your daily trend appears here."
            action={
              <Button onClick={openAddExpense} leadingIcon={<Plus aria-hidden="true" className="size-4" />}>
                Add expense
              </Button>
            }
            className="py-6"
          />
        ) : (
          <>
            <DailyBarChart days={days} currency={currency} highlightDate={today} height={180} />
            {peak ? (
              <p className="mt-2 text-xs text-muted">
                Biggest day: <span className="font-medium text-ink">{formatShortDate(peak.date)}</span> ·{' '}
                <span className="tabular">{formatMinor(peak.totalMinor, currency)}</span>
              </p>
            ) : null}
            <ChartDataTable
              caption={`Daily spending in ${formatMonthLabel(month)}`}
              columns={['Date', 'Spent']}
              rows={days.filter((d) => d.totalMinor > 0).map((d) => [formatShortDate(d.date), formatMinor(d.totalMinor, currency)])}
            />
          </>
        )}
      </div>
    </Card>
  )
}

interface CategoryOverviewCardProps {
  expenses: StoredExpense[] | undefined
  categoriesById: Map<number, StoredCategory>
  currency: string
}

function CategoryOverviewCard({ expenses, categoriesById, currency }: CategoryOverviewCardProps) {
  const byCategory = totalsByCategory(expenses ?? [])
  return (
    <Card as="section" aria-labelledby="categories-title">
      <CardHeader id="categories-title" title="Where it went" description="Top categories this month" />
      {expenses === undefined ? (
        <Skeleton className="h-40 w-full" />
      ) : byCategory.length === 0 ? (
        <EmptyState icon={PieIcon} title="Nothing to break down yet" description="Categories appear once you add expenses." className="py-8" />
      ) : (
        <CategoryBreakdown totals={byCategory} categoriesById={categoriesById} totalMinor={sumMinor(expenses)} currency={currency} limit={5} showDonut={false} />
      )}
    </Card>
  )
}
