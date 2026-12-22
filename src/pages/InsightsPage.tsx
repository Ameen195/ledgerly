import { ChartPie, Plus } from 'lucide-react'
import { ChartDataTable } from '../components/charts/ChartDataTable'
import { DailyBarChart } from '../components/charts/LazyCharts'
import { BudgetProgressCard } from '../components/budget/BudgetProgressCard'
import { CategoryBreakdown } from '../components/dashboard/CategoryBreakdown'
import { ComparisonText } from '../components/dashboard/ComparisonText'
import { DashboardCard } from '../components/dashboard/DashboardCard'
import { InsightsSkeleton } from '../components/dashboard/InsightsSkeleton'
import { StatCard } from '../components/dashboard/StatCard'
import { Button } from '../components/ui/Button'
import { Card, CardHeader } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { MonthSwitcher } from '../components/ui/MonthSwitcher'
import { PageHeader } from '../components/ui/PageHeader'
import {
  useBudgets,
  useCategories,
  useCategoryMap,
  useCurrency,
  useExpensesInMonth,
  useFirstExpenseDate,
  type StoredCategory,
  type StoredExpense,
} from '../hooks/useData'
import { formatDayMonth, formatDayRange, formatMonthLabel, formatMonthShort, formatShortDate, shiftMonth } from '../lib/dates'
import { formatMinor, roundDownEstimate } from '../lib/money'
import {
  averagePerDay,
  compareWithPreviousMonth,
  dailyTotals,
  elapsedDays,
  peakDay,
  sumMinor,
  totalsByCategory,
  type MonthComparison,
} from '../lib/summary'
import { useUiStore } from '../store/uiStore'
import type { Budget } from '../types/domain'

export default function InsightsPage() {
  const month = useUiStore((s) => s.selectedMonth)
  const setMonth = useUiStore((s) => s.setSelectedMonth)
  const openAddExpense = useUiStore((s) => s.openAddExpense)

  const expenses = useExpensesInMonth(month)
  const previousExpenses = useExpensesInMonth(shiftMonth(month, -1))
  const firstExpenseDate = useFirstExpenseDate()
  const categories = useCategories()
  const categoriesById = useCategoryMap(categories)
  const currency = useCurrency()
  const budgets = useBudgets()

  const loading =
    expenses === undefined || previousExpenses === undefined || firstExpenseDate === undefined || categories === undefined || budgets === undefined

  return (
    <>
      <title>Insights · Ledgerly</title>
      <PageHeader
        title="Insights"
        description="Where your money went, month by month."
        actions={<MonthSwitcher month={month} onChange={setMonth} />}
      />

      {loading ? (
        <InsightsSkeleton />
      ) : expenses.length === 0 ? (
        <Card>
          <EmptyState
            icon={ChartPie}
            title={`No spending in ${formatMonthLabel(month)}`}
            description="Pick another month, or add an expense dated in this month."
            action={
              <Button onClick={openAddExpense} leadingIcon={<Plus aria-hidden="true" className="size-4" />}>
                Add expense
              </Button>
            }
          />
        </Card>
      ) : (
        <MonthInsights
          month={month}
          expenses={expenses}
          comparison={compareWithPreviousMonth({ month, currentMinor: sumMinor(expenses), previousExpenses, firstExpenseDate })}
          budgets={budgets}
          categoriesById={categoriesById}
          currency={currency}
        />
      )}
    </>
  )
}

interface MonthInsightsProps {
  month: string
  expenses: StoredExpense[]
  comparison: MonthComparison
  budgets: Budget[]
  categoriesById: Map<number, StoredCategory>
  currency: string
}

/** Same grid as the Dashboard: one column, then thirds from 1280px. */
function MonthInsights({ month, expenses, comparison, budgets, categoriesById, currency }: MonthInsightsProps) {
  const total = sumMinor(expenses)
  const byCategory = totalsByCategory(expenses)
  const days = dailyTotals(expenses, month)
  const spendingDays = days.filter((d) => d.totalMinor > 0)
  const peak = peakDay(days)
  const elapsed = elapsedDays(month)

  return (
    <div className="space-y-4 md:space-y-6">
      <div className="grid auto-rows-fr grid-cols-2 gap-4 md:gap-6 xl:grid-cols-4">
        <StatCard label="Total spent" value={formatMinor(total, currency)} detail={formatDayRange(month, elapsed)} />
        <StatCard
          label="Daily average"
          value={formatMinor(roundDownEstimate(averagePerDay(total, month)), currency)}
          detail={`Over ${plural(elapsed, 'day')}`}
        />
        <StatCard label="Transactions" value={expenses.length} detail={`On ${plural(spendingDays.length, 'day')}`} />
        <StatCard
          label={`vs ${formatMonthShort(shiftMonth(month, -1))}`}
          value={comparison.kind === 'change' ? <Difference minor={comparison.change.deltaMinor} currency={currency} /> : <NoValue />}
          detail={<ComparisonText comparison={comparison} month={month} currency={currency} />}
        />
      </div>

      <div className="grid gap-4 md:gap-6 xl:grid-cols-3">
        <div className="min-w-0">
          <BudgetProgressCard month={month} spentMinor={total} budgets={budgets} currency={currency} />
        </div>

        <div className="min-w-0 xl:col-span-2">
          <DashboardCard labelledBy="insights-daily">
            <CardHeader
              id="insights-daily"
              title="Daily spending"
              description={
                peak ? (
                  <>
                    {/* Doubles as the key for the one gold bar. */}
                    <span aria-hidden="true" className="mr-1.5 inline-block size-2 rounded-xs bg-accent" />
                    Biggest day: {formatDayMonth(peak.date)}, {formatMinor(peak.totalMinor, currency)}
                  </>
                ) : undefined
              }
            />
            {/* A few bars in a tall chart are mostly empty space. */}
            <DailyBarChart days={days} currency={currency} peakDate={peak?.date} height={spendingDays.length <= 7 ? 160 : 240} />
            <ChartDataTable
              caption={`Daily spending in ${formatMonthLabel(month)}`}
              columns={['Date', 'Spent']}
              rows={spendingDays.map((d) => [formatShortDate(d.date), formatMinor(d.totalMinor, currency)])}
            />
          </DashboardCard>
        </div>

        <div className="min-w-0 xl:col-span-3">
          <DashboardCard labelledBy="insights-categories">
            <CardHeader
              id="insights-categories"
              title="By category"
              description={`${byCategory.length} ${byCategory.length === 1 ? 'category' : 'categories'}`}
            />
            <CategoryBreakdown totals={byCategory} categoriesById={categoriesById} currency={currency} />
          </DashboardCard>
        </div>
      </div>
    </div>
  )
}

const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? '' : 's'}`

/** "+₹663.50" or "−₹7,336.50" */
function Difference({ minor, currency }: { minor: number; currency: string }) {
  return (
    <>
      {minor > 0 ? '+' : minor < 0 ? '−' : ''}
      {formatMinor(Math.abs(minor), currency)}
    </>
  )
}

function NoValue() {
  return (
    <>
      <span aria-hidden="true">–</span>
      <span className="sr-only">No comparison</span>
    </>
  )
}
