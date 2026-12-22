import type { ReactNode } from 'react'
import { formatDayMonth, formatMonthLabel, formatShortDate } from '../../lib/dates'
import { formatMinor, roundDownEstimate } from '../../lib/money'
import { paceGap, spendingPace } from '../../lib/pace'
import { averagePerDay, dailyTotals, peakDay, sumMinor } from '../../lib/summary'
import type { Expense } from '../../types/domain'
import { ChartDataTable } from '../charts/ChartDataTable'
import { SpendingPaceChart } from '../charts/LazyCharts'
import { CardHeader } from '../ui/Card'
import { DashboardCard } from './DashboardCard'

interface SpendingPaceCardProps {
  month: string
  expenses: Expense[]
  /** This month's budget, or null when none is set. */
  limitMinor: number | null
  currency: string
}

/** How the month is building up: chart, one-line summary, and the numbers as a table. */
export function SpendingPaceCard({ month, expenses, limitMinor, currency }: SpendingPaceCardProps) {
  const days = dailyTotals(expenses, month)
  const points = spendingPace(days, limitMinor)
  const gap = paceGap(points)
  const peak = peakDay(days)
  const hasBudget = limitMinor !== null

  return (
    <DashboardCard labelledBy="pace-title">
      <CardHeader id="pace-title" title="Spending pace" action={hasBudget ? <Legend /> : null} />
      <SpendingPaceChart points={points} currency={currency} height={200} />

      <p className="mt-3 text-sm text-muted">
        {gap === null ? (
          <>
            <Figure>{formatMinor(roundDownEstimate(averagePerDay(sumMinor(expenses), month)), currency)}</Figure> a day on average.
          </>
        ) : gap === 0 ? (
          'Exactly on your budget pace.'
        ) : (
          <>
            <Figure>{formatMinor(roundDownEstimate(Math.abs(gap)), currency)}</Figure> {gap > 0 ? 'above' : 'below'} your budget pace.
          </>
        )}
        {peak ? (
          <>
            {' '}
            Biggest day: <span className="whitespace-nowrap">{formatDayMonth(peak.date)}</span>, <Figure>{formatMinor(peak.totalMinor, currency)}</Figure>.
          </>
        ) : null}
      </p>

      <ChartDataTable
        caption={`Spending by day in ${formatMonthLabel(month)}`}
        columns={hasBudget ? ['Date', 'Spent', 'Total so far', 'Budget pace'] : ['Date', 'Spent', 'Total so far']}
        rows={points
          .filter((p) => p.dayMinor > 0)
          .map((p) => [
            formatShortDate(p.date),
            formatMinor(p.dayMinor, currency),
            formatMinor(p.spentMinor ?? 0, currency),
            ...(p.paceMinor === null ? [] : [formatMinor(roundDownEstimate(p.paceMinor), currency)]),
          ])}
      />
    </DashboardCard>
  )
}

function Figure({ children }: { children: ReactNode }) {
  return <span className="tabular font-medium text-ink">{children}</span>
}

/** Line samples drawn like the lines themselves, so they match without relying on colour. */
function Legend() {
  return (
    <ul className="flex shrink-0 items-center gap-4 text-xs text-muted">
      <li className="flex items-center gap-1.5">
        <span aria-hidden="true" className="h-0.5 w-4 rounded-full bg-ink" />
        Spent
      </li>
      <li className="flex items-center gap-1.5">
        <span aria-hidden="true" className="w-4 border-t-2 border-dashed border-muted" />
        Budget pace
      </li>
    </ul>
  )
}
