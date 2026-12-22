import { describe, expect, it } from 'vitest'
import { budgetHealth, budgetStatus, dailyAllowance, detectBudgetCrossing, projectMonthEnd, resolveBudget } from './budget'

describe('resolveBudget', () => {
  const budgets = [
    { month: 'default', limitMinor: 3_000_000 },
    { month: '2026-12', limitMinor: 5_000_000 },
  ]

  it('prefers the month-specific budget', () => {
    expect(resolveBudget(budgets, '2026-12')).toEqual({ limitMinor: 5_000_000, source: 'month' })
  })

  it('falls back to the default budget', () => {
    expect(resolveBudget(budgets, '2026-11')).toEqual({ limitMinor: 3_000_000, source: 'default' })
  })

  it('returns null when no budget is set', () => {
    expect(resolveBudget([], '2026-12')).toBeNull()
  })
})

describe('budgetStatus', () => {
  it('is ok below 80%', () => {
    expect(budgetStatus(7_900, 10_000)).toEqual({ state: 'ok', ratio: 0.79, remainingMinor: 2_100, overMinor: 0 })
  })

  it('warns from 80% up to and including the limit', () => {
    expect(budgetStatus(8_000, 10_000).state).toBe('warning')
    expect(budgetStatus(10_000, 10_000)).toEqual({ state: 'warning', ratio: 1, remainingMinor: 0, overMinor: 0 })
  })

  it('is over once spending exceeds the limit', () => {
    expect(budgetStatus(12_500, 10_000)).toEqual({ state: 'over', ratio: 1.25, remainingMinor: 0, overMinor: 2_500 })
  })
})

describe('dailyAllowance', () => {
  it('spreads what is left over the remaining days including today', () => {
    // Dec has 31 days; on the 21st, 11 days remain (21..31).
    expect(dailyAllowance(110_000, '2026-12', '2026-12-21')).toBe(10_000)
  })

  it('covers the whole month for a future month', () => {
    expect(dailyAllowance(31_000, '2027-01', '2026-12-21')).toBe(1_000)
  })

  it('is null for past months or when nothing is left', () => {
    expect(dailyAllowance(5_000, '2026-11', '2026-12-21')).toBeNull()
    expect(dailyAllowance(0, '2026-12', '2026-12-21')).toBeNull()
  })
})

describe('projectMonthEnd', () => {
  it('extrapolates the pace so far', () => {
    expect(projectMonthEnd(10_000, '2026-12', '2026-12-10')).toBe(31_000)
  })

  it('is null for other months or with no spending', () => {
    expect(projectMonthEnd(10_000, '2026-11', '2026-12-10')).toBeNull()
    expect(projectMonthEnd(0, '2026-12', '2026-12-10')).toBeNull()
  })
})

describe('budgetHealth', () => {
  // Day 10 of 31: spending x means heading for 3.1x.
  const health = (spent: number, month = '2026-12') => budgetHealth(spent, 10_000, month, '2026-12-10')

  it('is on track only while the month-end estimate fits the budget', () => {
    expect(health(0)).toBe('on-track')
    expect(health(3_200)).toBe('on-track') // heading for 9,920
    expect(health(3_300)).toBe('within') // heading for 10,230
    expect(health(7_900)).toBe('within')
  })

  it('warns near the limit and once over it, whatever the estimate', () => {
    expect(health(8_000)).toBe('near-limit')
    expect(health(10_000)).toBe('near-limit')
    expect(health(10_001)).toBe('over')
  })

  it('describes a finished month by its result, not as "on track"', () => {
    expect(health(1_000, '2026-11')).toBe('within')
    expect(health(12_000, '2026-11')).toBe('over')
  })
})

describe('detectBudgetCrossing', () => {
  it('detects going over the limit', () => {
    expect(detectBudgetCrossing(9_000, 10_500, 10_000)).toBe('crossed-limit')
    expect(detectBudgetCrossing(10_000, 10_001, 10_000)).toBe('crossed-limit')
  })

  it('detects reaching the warning threshold', () => {
    expect(detectBudgetCrossing(7_000, 8_000, 10_000)).toBe('crossed-warning')
  })

  it('stays quiet when no threshold is crossed', () => {
    expect(detectBudgetCrossing(1_000, 2_000, 10_000)).toBeNull()
    expect(detectBudgetCrossing(8_500, 9_000, 10_000)).toBeNull() // already warned
    expect(detectBudgetCrossing(11_000, 12_000, 10_000)).toBeNull() // already over
    expect(detectBudgetCrossing(9_000, 8_000, 10_000)).toBeNull() // spending went down
    expect(detectBudgetCrossing(0, 100, 0)).toBeNull() // no budget
  })

  it('jumping straight past both thresholds reports the limit', () => {
    expect(detectBudgetCrossing(1_000, 20_000, 10_000)).toBe('crossed-limit')
  })
})
