import { todayIso } from './dates'
import { elapsedDays, type DailyTotal } from './summary'

/**
 * Pure calculations behind the dashboard's spending pace chart: the running
 * total for the month against an even spread of the budget.
 */

export interface PacePoint {
  date: string
  /** Day of month, 1..31. */
  day: number
  /** Spent on this day alone. */
  dayMinor: number
  /** Running total up to and including this day; null for days still to come. */
  spentMinor: number | null
  /** The budget spread evenly over the month, up to this day; null without a budget. */
  paceMinor: number | null
}

/** One point per day of the month. `days` is the zero-filled output of dailyTotals(). */
export function spendingPace(days: readonly DailyTotal[], limitMinor: number | null, today: string = todayIso()): PacePoint[] {
  const month = days[0]?.date.slice(0, 7)
  if (month === undefined) return []

  // The line stops at today. If an expense is dated later (the device clock
  // was changed, say), it runs on to that day so it still ends at the total.
  const lastSpendingDay = days.reduce((last, d) => (d.totalMinor > 0 ? d.day : last), 0)
  const throughDay = Math.max(elapsedDays(month, today), lastSpendingDay)

  let running = 0
  return days.map((d) => {
    running += d.totalMinor
    return {
      date: d.date,
      day: d.day,
      dayMinor: d.totalMinor,
      spentMinor: d.day <= throughDay ? running : null,
      paceMinor: limitMinor === null ? null : Math.round((limitMinor * d.day) / days.length),
    }
  })
}

/** The last point with a running total: today, in the current month. */
export function latestPoint(points: readonly PacePoint[]): PacePoint | null {
  return points.findLast((p) => p.spentMinor !== null) ?? null
}

/**
 * How far spending is from an even pace at the latest point: positive means
 * spending faster than the budget allows. Null without a budget.
 */
export function paceGap(points: readonly PacePoint[]): number | null {
  const latest = latestPoint(points)
  if (!latest || latest.spentMinor === null || latest.paceMinor === null) return null
  return latest.spentMinor - latest.paceMinor
}
