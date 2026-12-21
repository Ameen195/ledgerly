import { describe, expect, it } from 'vitest'
import type { Expense } from '../types/domain'
import { filterExpenses, groupByDate, hasActiveFilters, sortExpensesNewestFirst, takeWholeGroups } from './filters'

let nextId = 1
const exp = (date: string, amountMinor: number, categoryId: number, note = '', createdAt = `${date}T10:00:00.000Z`): Expense => ({
  id: nextId++,
  date,
  amountMinor,
  categoryId,
  note,
  createdAt,
  updatedAt: createdAt,
})

const categories = new Map([
  [1, { name: 'Food' }],
  [2, { name: 'Transport' }],
])

const data = [
  exp('2026-12-20', 25000, 1, 'Lunch with team'),
  exp('2026-12-21', 4500, 2, 'Metro card'),
  exp('2026-12-21', 12000, 1, 'Groceries', '2026-12-21T18:00:00.000Z'),
  exp('2026-12-19', 99900, 2, 'Cab to airport'),
]

describe('filterExpenses', () => {
  it('returns everything with no filters', () => {
    expect(filterExpenses(data, { query: '', categoryId: null }, categories)).toHaveLength(4)
  })

  it('filters by category', () => {
    expect(filterExpenses(data, { query: '', categoryId: 2 }, categories).map((e) => e.note)).toEqual([
      'Metro card',
      'Cab to airport',
    ])
  })

  it('searches note case-insensitively', () => {
    expect(filterExpenses(data, { query: 'LUNCH', categoryId: null }, categories)).toHaveLength(1)
  })

  it('searches by category name and amount', () => {
    expect(filterExpenses(data, { query: 'transport', categoryId: null }, categories)).toHaveLength(2)
    expect(filterExpenses(data, { query: '999', categoryId: null }, categories).map((e) => e.note)).toEqual([
      'Cab to airport',
    ])
  })

  it('requires every word to match', () => {
    expect(filterExpenses(data, { query: 'food groceries', categoryId: null }, categories)).toHaveLength(1)
    expect(filterExpenses(data, { query: 'food metro', categoryId: null }, categories)).toHaveLength(0)
  })

  it('combines search and category', () => {
    expect(filterExpenses(data, { query: 'card', categoryId: 1 }, categories)).toHaveLength(0)
  })
})

describe('hasActiveFilters', () => {
  it('ignores whitespace-only queries', () => {
    expect(hasActiveFilters({ query: '  ', categoryId: null })).toBe(false)
    expect(hasActiveFilters({ query: '', categoryId: 3 })).toBe(true)
  })
})

describe('sorting and grouping', () => {
  it('sorts newest date first, then newest created within a day', () => {
    expect(sortExpensesNewestFirst(data).map((e) => e.note)).toEqual([
      'Groceries',
      'Metro card',
      'Lunch with team',
      'Cab to airport',
    ])
  })

  it('groups by date with daily totals', () => {
    const groups = groupByDate(data)
    expect(groups.map((g) => [g.date, g.totalMinor, g.expenses.length])).toEqual([
      ['2026-12-21', 16500, 2],
      ['2026-12-20', 25000, 1],
      ['2026-12-19', 99900, 1],
    ])
  })

  it('handles an empty list', () => {
    expect(groupByDate([])).toEqual([])
  })
})

describe('takeWholeGroups', () => {
  const day = (date: string, n: number) => ({
    date,
    totalMinor: n * 100,
    expenses: Array.from({ length: n }, (_, i) => ({ id: i, amountMinor: 100, categoryId: 1, note: '', date, createdAt: '', updatedAt: '' })),
  })
  const groups = [day('2026-12-03', 3), day('2026-12-02', 4), day('2026-12-01', 2)]

  it('keeps whole days until the limit is reached, never splitting a day', () => {
    const { shown, hiddenCount } = takeWholeGroups(groups, 5)
    expect(shown.map((g) => g.date)).toEqual(['2026-12-03', '2026-12-02'])
    expect(shown[1]!.expenses).toHaveLength(4) // the day that crosses the limit is kept whole
    expect(hiddenCount).toBe(2)
  })

  it('shows everything when under the limit', () => {
    expect(takeWholeGroups(groups, 100)).toEqual({ shown: groups, hiddenCount: 0 })
  })

  it('handles an empty list', () => {
    expect(takeWholeGroups([], 10)).toEqual({ shown: [], hiddenCount: 0 })
  })
})

describe('search text cache', () => {
  it('reflects a renamed category on the next search', () => {
    const expense = { id: 1, amountMinor: 500, categoryId: 7, note: 'Lunch', date: '2026-12-01', createdAt: '', updatedAt: '' }
    expect(filterExpenses([expense], { query: 'meals', categoryId: null }, new Map([[7, { name: 'Food' }]]))).toEqual([])
    expect(filterExpenses([expense], { query: 'meals', categoryId: null }, new Map([[7, { name: 'Meals' }]]))).toEqual([expense])
  })
})

describe('sortExpensesNewestFirst ordering', () => {
  it('orders by date, then by creation time, newest first', () => {
    const e = (id: number, date: string, createdAt: string) => ({ id, amountMinor: 1, categoryId: 1, note: '', date, createdAt, updatedAt: '' })
    const sorted = sortExpensesNewestFirst([
      e(1, '2026-11-30', '2026-11-30T08:00:00.000Z'),
      e(2, '2026-12-01', '2026-12-01T08:00:00.000Z'),
      e(3, '2026-12-01', '2026-12-01T21:00:00.000Z'),
      e(4, '2025-12-31', '2026-01-02T00:00:00.000Z'),
    ])
    expect(sorted.map((x) => x.id)).toEqual([3, 2, 1, 4])
  })
})
