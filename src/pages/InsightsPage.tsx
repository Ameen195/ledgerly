import { ChartPie, Plus } from 'lucide-react'
import { ChartDataTable } from '../components/charts/ChartDataTable'
import { DailyBarChart } from '../components/charts/LazyCharts'
import { BudgetProgressCard } from '../components/budget/BudgetProgressCard'
import { CategoryBreakdown } from '../components/dashboard/CategoryBreakdown'
import { ChangeBadge } from '../components/dashboard/ChangeBadge'
import { StatCard } from '../components/dashboard/StatCard'
import { Button } from '../components/ui/Button'
import { Card, CardHeader } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { MonthSwitcher } from '../components/ui/MonthSwitcher'
import { PageHeader } from '../components/ui/PageHeader'
import { Skeleton } from '../components/ui/Skeleton'
import { useBudgets, useCategories, useCategoryMap, useCurrency, useExpensesInMonth } from '../hooks/useData'
import { formatMonthLabel, formatMonthShort, formatShortDate, shiftMonth, todayIso } from '../lib/dates'
import { formatMinor } from '../lib/money'
import { averagePerDay, compareTotals, dailyTotals, peakDay, sumMinor, totalsByCategory } from '../lib/summary'
import { useUiStore } from '../store/uiStore'

export default function InsightsPage() {
  const month = useUiStore((s) => s.selectedMonth)
  const setMonth = useUiStore((s) => s.setSelectedMonth)
  const openAddExpense = useUiStore((s) => s.openAddExpense)
  const previousMonth = shiftMonth(month, -1)
  const today = todayIso()

  const expenses = useExpensesInMonth(month)
  const previousExpenses = useExpensesInMonth(previousMonth)
  const categories = useCategories()
  const categoriesById = useCategoryMap(categories)
  const currency = useCurrency()
  const budgets = useBudgets()

  const loading = expenses === undefined || previousExpenses === undefined || categories === undefined
  const total = expenses ? sumMinor(expenses) : 0
  const previousTotal = previousExpenses ? sumMinor(previousExpenses) : 0
  const days = dailyTotals(expenses ?? [], month)
  const peak = peakDay(days)
  const byCategory = totalsByCategory(expenses ?? [])
  const highlight = today.startsWith(month) ? today : peak?.date

  return (
    <>
      <title>Insights · Ledgerly</title>
      <PageHeader
        title="Insights"
        description="Where your money went, month by month."
        actions={<MonthSwitcher month={month} onChange={setMonth} />}
      />

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" role="status">
          <span className="sr-only">Loading insights</span>
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-[104px] rounded-card" />
          ))}
        </div>
      ) : total === 0 ? (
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
        <div className="space-y-4 lg:space-y-5">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-5">
            <StatCard label="Total spent" value={formatMinor(total, currency)} />
            <StatCard
              label="Daily average"
              value={formatMinor(averagePerDay(total, month, today), currency)}
              footnote={today.startsWith(month) ? 'So far this month' : undefined}
            />
            <StatCard label="Transactions" value={expenses.length} />
            <StatCard
              label={`vs ${formatMonthShort(previousMonth)}`}
              value={formatMinor(previousTotal, currency)}
              footnote={<ChangeBadge change={compareTotals(total, previousTotal)} comparedTo={formatMonthShort(previousMonth)} currency={currency} />}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-5 lg:gap-5">
            <div className="flex flex-col gap-4 lg:col-span-2 lg:gap-5">
              <BudgetProgressCard month={month} spentMinor={total} budgets={budgets} currency={currency} />
              <Card as="section" aria-labelledby="insights-categories">
                <CardHeader id="insights-categories" title="By category" description={`${byCategory.length} categories`} />
                <CategoryBreakdown totals={byCategory} categoriesById={categoriesById} totalMinor={total} currency={currency} donutSize={200} />
              </Card>
            </div>

            <Card as="section" aria-labelledby="insights-daily" className="lg:col-span-3 lg:self-start">
              <CardHeader
                id="insights-daily"
                title="Daily spending"
                description={peak ? `Biggest day: ${formatShortDate(peak.date)} · ${formatMinor(peak.totalMinor, currency)}` : undefined}
              />
              <DailyBarChart days={days} currency={currency} highlightDate={highlight} height={280} />
              <ChartDataTable
                caption={`Daily spending in ${formatMonthLabel(month)}`}
                columns={['Date', 'Spent']}
                rows={days.filter((d) => d.totalMinor > 0).map((d) => [formatShortDate(d.date), formatMinor(d.totalMinor, currency)])}
              />
            </Card>
          </div>
        </div>
      )}
    </>
  )
}
