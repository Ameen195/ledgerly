import type { Expense } from '../types/domain'
import { daysInMonth, monthRange, shiftMonth, todayIso } from './dates'

/**
 * Pure calculations behind the dashboard and insights. Every function takes
 * plain data and returns plain data, so they are easy to test and reuse.
 * All money stays in integer minor units.
 */

export function sumMinor(expenses: readonly Pick<Expense, 'amountMinor'>[]): number {
  return expenses.reduce((total, e) => total + e.amountMinor, 0)
}

export function expensesInMonth<T extends Pick<Expense, 'date'>>(expenses: readonly T[], month: string): T[] {
  const { start, end } = monthRange(month)
  return expenses.filter((e) => e.date >= start && e.date <= end)
}

export interface CategoryTotal {
  categoryId: number
  totalMinor: number
  count: number
  /** Share of the overall total, 0..1. */
  share: number
}

/** Totals per category, largest first. Shares add up to 1 (or are 0 when nothing was spent). */
export function totalsByCategory(expenses: readonly Expense[]): CategoryTotal[] {
  const map = new Map<number, { totalMinor: number; count: number }>()
  for (const e of expenses) {
    const entry = map.get(e.categoryId) ?? { totalMinor: 0, count: 0 }
    entry.totalMinor += e.amountMinor
    entry.count += 1
    map.set(e.categoryId, entry)
  }
  const grandTotal = sumMinor(expenses)
  return [...map.entries()]
    .map(([categoryId, { totalMinor, count }]) => ({
      categoryId,
      totalMinor,
      count,
      share: grandTotal === 0 ? 0 : totalMinor / grandTotal,
    }))
    .sort((a, b) => b.totalMinor - a.totalMinor || a.categoryId - b.categoryId)
}

export interface DailyTotal {
  date: string
  /** Day of month, 1..31 (handy for axis labels). */
  day: number
  totalMinor: number
}

/** One entry per day of the month (zero-filled), so charts have no gaps. */
export function dailyTotals(expenses: readonly Expense[], month: string): DailyTotal[] {
  const byDate = new Map<string, number>()
  for (const e of expenses) byDate.set(e.date, (byDate.get(e.date) ?? 0) + e.amountMinor)

  return Array.from({ length: daysInMonth(month) }, (_, i) => {
    const day = i + 1
    const date = `${month}-${String(day).padStart(2, '0')}`
    return { date, day, totalMinor: byDate.get(date) ?? 0 }
  })
}

/**
 * Days of the month that have happened: all of them for past months, up to
 * today for the current month, none for future months.
 */
export function elapsedDays(month: string, today: string = todayIso()): number {
  const thisMonth = today.slice(0, 7)
  if (month < thisMonth) return daysInMonth(month)
  if (month > thisMonth) return 0
  return Number(today.slice(8, 10))
}

/** Average spend per elapsed day, rounded to whole minor units. */
export function averagePerDay(totalMinor: number, month: string, today: string = todayIso()): number {
  const days = elapsedDays(month, today)
  return days === 0 ? 0 : Math.round(totalMinor / days)
}

export interface Change {
  deltaMinor: number
  /** Relative change (0.25 = +25%), or null when the previous value was 0. */
  ratio: number | null
  direction: 'up' | 'down' | 'flat'
}

export function compareTotals(currentMinor: number, previousMinor: number): Change {
  const deltaMinor = currentMinor - previousMinor
  return {
    deltaMinor,
    ratio: previousMinor === 0 ? null : deltaMinor / previousMinor,
    direction: deltaMinor > 0 ? 'up' : deltaMinor < 0 ? 'down' : 'flat',
  }
}

export type MonthComparison =
  /** `throughDay`: compared with day 1 to this day of last month; null = the whole month. */
  | { kind: 'change'; change: Change; throughDay: number | null }
  /** Nothing was recorded before this month. */
  | { kind: 'first-month' }
  /** There are older expenses, but none last month. */
  | { kind: 'previous-empty' }
  /** Last month's spending all came later in the month than today. */
  | { kind: 'previous-later' }

/**
 * Compare a month with the same days of the month before it. Setting 22 days
 * against a full month would always look like a saving, and an empty previous
 * month gives nothing to compare with, so those cases are reported separately.
 */
export function compareWithPreviousMonth({
  month,
  currentMinor,
  previousExpenses,
  firstExpenseDate,
  today = todayIso(),
}: {
  month: string
  currentMinor: number
  previousExpenses: readonly Pick<Expense, 'date' | 'amountMinor'>[]
  /** Date of the oldest expense, or null when there are none. */
  firstExpenseDate: string | null
  today?: string
}): MonthComparison {
  if (firstExpenseDate === null || firstExpenseDate >= monthRange(month).start) return { kind: 'first-month' }
  if (sumMinor(previousExpenses) === 0) return { kind: 'previous-empty' }

  const previousLength = daysInMonth(shiftMonth(month, -1))
  const elapsed = elapsedDays(month, today)
  const wholeMonth = elapsed >= daysInMonth(month) || elapsed >= previousLength
  const sameDays = wholeMonth ? previousExpenses : previousExpenses.filter((e) => Number(e.date.slice(8, 10)) <= elapsed)
  const previousMinor = sumMinor(sameDays)
  if (previousMinor === 0) return { kind: 'previous-later' }
  return { kind: 'change', change: compareTotals(currentMinor, previousMinor), throughDay: wholeMonth ? null : elapsed }
}

/** The single biggest expense day of a month, or null if nothing was spent. */
export function peakDay(days: readonly DailyTotal[]): DailyTotal | null {
  let peak: DailyTotal | null = null
  for (const d of days) if (d.totalMinor > 0 && (!peak || d.totalMinor > peak.totalMinor)) peak = d
  return peak
}

