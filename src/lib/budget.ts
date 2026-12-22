import { DEFAULT_BUDGET_KEY, type Budget } from '../types/domain'
import { daysInMonth, todayIso } from './dates'
import { elapsedDays } from './summary'

/** At this share of the budget we start warning. */
export const WARNING_THRESHOLD = 0.8

export interface ResolvedBudget {
  limitMinor: number
  /** "month" = set for this month only; "default" = the every-month budget. */
  source: 'month' | 'default'
}

/** A month's own budget wins over the default budget. */
export function resolveBudget(budgets: readonly Budget[], month: string): ResolvedBudget | null {
  const own = budgets.find((b) => b.month === month)
  if (own) return { limitMinor: own.limitMinor, source: 'month' }
  const fallback = budgets.find((b) => b.month === DEFAULT_BUDGET_KEY)
  if (fallback) return { limitMinor: fallback.limitMinor, source: 'default' }
  return null
}

export type BudgetState = 'ok' | 'warning' | 'over'

export interface BudgetStatus {
  state: BudgetState
  /** spent / limit (can exceed 1). */
  ratio: number
  /** Money left; 0 once over budget. */
  remainingMinor: number
  /** How far over; 0 while within budget. */
  overMinor: number
}

export function budgetStatus(spentMinor: number, limitMinor: number): BudgetStatus {
  const ratio = limitMinor > 0 ? spentMinor / limitMinor : 0
  const state: BudgetState = spentMinor > limitMinor ? 'over' : ratio >= WARNING_THRESHOLD ? 'warning' : 'ok'
  return {
    state,
    ratio,
    remainingMinor: Math.max(limitMinor - spentMinor, 0),
    overMinor: Math.max(spentMinor - limitMinor, 0),
  }
}

/**
 * Money per remaining day (including today) to stay within budget.
 * Null for past months or when nothing is left.
 */
export function dailyAllowance(remainingMinor: number, month: string, today: string = todayIso()): number | null {
  const thisMonth = today.slice(0, 7)
  if (remainingMinor <= 0 || month < thisMonth) return null
  // Current month: today still counts as a day you can spend on.
  const daysLeft = month === thisMonth ? daysInMonth(month) - elapsedDays(month, today) + 1 : daysInMonth(month)
  return daysLeft > 0 ? Math.floor(remainingMinor / daysLeft) : null
}

/**
 * Straight-line projection of month-end spend from the pace so far.
 * Only meaningful for the current month (null otherwise or with no data yet).
 */
export function projectMonthEnd(spentMinor: number, month: string, today: string = todayIso()): number | null {
  if (month !== today.slice(0, 7)) return null
  const elapsed = elapsedDays(month, today)
  if (elapsed === 0 || spentMinor === 0) return null
  return Math.round((spentMinor / elapsed) * daysInMonth(month))
}

/**
 * "within": under 80%, but heading past the limit at the current pace, or the
 * month is over. "on-track" is only claimed while the estimate fits the budget.
 */
export type BudgetHealth = 'on-track' | 'within' | 'near-limit' | 'over'

/** The one status shown for a budget, everywhere it appears. */
export function budgetHealth(spentMinor: number, limitMinor: number, month: string, today: string = todayIso()): BudgetHealth {
  const { state } = budgetStatus(spentMinor, limitMinor)
  if (state === 'over') return 'over'
  if (state === 'warning') return 'near-limit'
  if (month < today.slice(0, 7)) return 'within'
  const projection = projectMonthEnd(spentMinor, month, today)
  return projection !== null && projection > limitMinor ? 'within' : 'on-track'
}

export type BudgetCrossing = 'crossed-warning' | 'crossed-limit' | null

/** Did a change in spending (e.g. adding an expense) cross a threshold? Used to show a one-off alert. */
export function detectBudgetCrossing(beforeMinor: number, afterMinor: number, limitMinor: number): BudgetCrossing {
  if (limitMinor <= 0 || afterMinor <= beforeMinor) return null
  if (beforeMinor <= limitMinor && afterMinor > limitMinor) return 'crossed-limit'
  const warnAt = limitMinor * WARNING_THRESHOLD
  if (beforeMinor < warnAt && afterMinor >= warnAt) return 'crossed-warning'
  return null
}
