import { describe, expect, it } from 'vitest'
import type { Expense } from '../types/domain'
import {
  averagePerDay,
  compareTotals,
  compareWithPreviousMonth,
  dailyTotals,
  elapsedDays,
  expensesInMonth,
  peakDay,
  sumMinor,
  totalsByCategory,
} from './summary'

const e = (date: string, amountMinor: number, categoryId: number): Expense => ({
  date,
  amountMinor,
  categoryId,
  note: '',
  createdAt: `${date}T00:00:00.000Z`,
  updatedAt: `${date}T00:00:00.000Z`,
})

const december = [e('2026-12-01', 10000, 1), e('2026-12-01', 5000, 2), e('2026-12-15', 25000, 1), e('2026-12-31', 10000, 3)]

describe('sumMinor', () => {
  it('adds integer minor units exactly', () => {
    // 0.1 + 0.2 as floats is 0.30000000000000004; as paise it is exact.
    expect(sumMinor([{ amountMinor: 10 }, { amountMinor: 20 }])).toBe(30)
    expect(sumMinor([])).toBe(0)
  })
})

describe('expensesInMonth', () => {
  it('keeps only dates inside the month, inclusive of both ends', () => {
    const mixed = [...december, e('2026-11-30', 1, 1), e('2027-01-01', 1, 1)]
    expect(expensesInMonth(mixed, '2026-12')).toHaveLength(4)
  })
})

describe('totalsByCategory', () => {
  it('totals, counts and sorts by amount', () => {
    expect(totalsByCategory(december)).toEqual([
      { categoryId: 1, totalMinor: 35000, count: 2, share: 0.7 },
      { categoryId: 3, totalMinor: 10000, count: 1, share: 0.2 },
      { categoryId: 2, totalMinor: 5000, count: 1, share: 0.1 },
    ])
  })

  it('returns an empty list for no expenses', () => {
    expect(totalsByCategory([])).toEqual([])
  })
})

describe('dailyTotals', () => {
  it('zero-fills every day of the month', () => {
    const days = dailyTotals(december, '2026-12')
    expect(days).toHaveLength(31)
    expect(days[0]).toEqual({ date: '2026-12-01', day: 1, totalMinor: 15000 })
    expect(days[1]?.totalMinor).toBe(0)
    expect(days[30]).toEqual({ date: '2026-12-31', day: 31, totalMinor: 10000 })
  })

  it('handles February in leap years', () => {
    expect(dailyTotals([], '2024-02')).toHaveLength(29)
  })
})

describe('elapsedDays and averagePerDay', () => {
  it('counts days so far in the current month', () => {
    expect(elapsedDays('2026-12', '2026-12-10')).toBe(10)
    expect(elapsedDays('2026-11', '2026-12-10')).toBe(30)
    expect(elapsedDays('2027-01', '2026-12-10')).toBe(0)
  })

  it('averages over elapsed days only', () => {
    expect(averagePerDay(50000, '2026-12', '2026-12-10')).toBe(5000)
    expect(averagePerDay(31000, '2026-12', '2027-01-05')).toBe(1000)
    expect(averagePerDay(100, '2027-02', '2026-12-10')).toBe(0)
  })

  it('rounds to whole minor units', () => {
    expect(averagePerDay(100, '2026-12', '2026-12-03')).toBe(33)
  })
})

describe('compareTotals', () => {
  it('reports increases, decreases and no change', () => {
    expect(compareTotals(15000, 10000)).toEqual({ deltaMinor: 5000, ratio: 0.5, direction: 'up' })
    expect(compareTotals(5000, 10000)).toEqual({ deltaMinor: -5000, ratio: -0.5, direction: 'down' })
    expect(compareTotals(100, 100)).toEqual({ deltaMinor: 0, ratio: 0, direction: 'flat' })
  })

  it('has no ratio when the previous month was zero', () => {
    expect(compareTotals(100, 0)).toEqual({ deltaMinor: 100, ratio: null, direction: 'up' })
  })
})

describe('compareWithPreviousMonth', () => {
  const november = [e('2026-11-01', 20000, 1), e('2026-11-22', 10000, 1), e('2026-11-28', 50000, 1)]
  const base = { month: '2026-12', currentMinor: 15000, previousExpenses: november, firstExpenseDate: '2026-11-01' }

  it('compares with the same days of last month, not the whole of it', () => {
    expect(compareWithPreviousMonth({ ...base, today: '2026-12-22' })).toEqual({
      kind: 'change',
      change: { deltaMinor: -15000, ratio: -0.5, direction: 'down' },
      throughDay: 22,
    })
  })

  it('uses the whole previous month once the month is over, or is as long', () => {
    const whole = { kind: 'change', change: { deltaMinor: -65000, ratio: -0.8125, direction: 'down' }, throughDay: null }
    expect(compareWithPreviousMonth({ ...base, today: '2027-01-05' })).toEqual(whole)
    expect(compareWithPreviousMonth({ ...base, today: '2026-12-30' })).toEqual(whole)
  })

  it('reports the first tracked month instead of a comparison', () => {
    const first = { ...base, previousExpenses: [], today: '2026-12-22' }
    expect(compareWithPreviousMonth({ ...first, firstExpenseDate: '2026-12-01' })).toEqual({ kind: 'first-month' })
    expect(compareWithPreviousMonth({ ...first, firstExpenseDate: null })).toEqual({ kind: 'first-month' })
  })

  it('says when last month is empty but older months are not', () => {
    const gap = { ...base, previousExpenses: [], firstExpenseDate: '2026-08-14', today: '2026-12-22' }
    expect(compareWithPreviousMonth(gap)).toEqual({ kind: 'previous-empty' })
  })

  it('does not compare when last month had no spending by this day', () => {
    const later = { ...base, previousExpenses: [e('2026-11-28', 50000, 1)], firstExpenseDate: '2026-11-28' }
    expect(compareWithPreviousMonth({ ...later, today: '2026-12-10' })).toEqual({ kind: 'previous-later' })
  })
})

describe('peakDay', () => {
  it('finds the highest-spend day', () => {
    expect(peakDay(dailyTotals(december, '2026-12'))?.date).toBe('2026-12-15')
  })

  it('returns null when nothing was spent', () => {
    expect(peakDay(dailyTotals([], '2026-12'))).toBeNull()
  })
})
