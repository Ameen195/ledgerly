import { describe, expect, it } from 'vitest'
import type { DailyTotal } from './summary'
import { latestPoint, paceGap, spendingPace } from './pace'

/** A 30-day month (November 2026) with spending on the given days. */
const days = (spent: Record<number, number>): DailyTotal[] =>
  Array.from({ length: 30 }, (_, i) => ({
    date: `2026-11-${String(i + 1).padStart(2, '0')}`,
    day: i + 1,
    totalMinor: spent[i + 1] ?? 0,
  }))

describe('spendingPace', () => {
  it('adds up spending and stops at today', () => {
    const points = spendingPace(days({ 1: 1000, 3: 500 }), null, '2026-11-04')
    expect(points).toHaveLength(30)
    expect(points.slice(0, 5).map((p) => p.spentMinor)).toEqual([1000, 1000, 1500, 1500, null])
    expect(points[2]).toEqual({ date: '2026-11-03', day: 3, dayMinor: 500, spentMinor: 1500, paceMinor: null })
  })

  it('spreads the budget evenly and ends exactly on it', () => {
    const points = spendingPace(days({}), 300000, '2026-11-04')
    expect(points[0]?.paceMinor).toBe(10000)
    expect(points[14]?.paceMinor).toBe(150000)
    expect(points[29]?.paceMinor).toBe(300000)
  })

  it('covers every day of a past month', () => {
    const points = spendingPace(days({ 2: 700 }), null, '2026-12-22')
    expect(points[29]?.spentMinor).toBe(700)
  })

  it('still ends at the month total when an expense is dated after today', () => {
    const points = spendingPace(days({ 1: 100, 10: 200 }), null, '2026-11-04')
    expect(latestPoint(points)).toMatchObject({ day: 10, spentMinor: 300 })
  })

  it('returns nothing for no days', () => {
    expect(spendingPace([], 1000, '2026-11-04')).toEqual([])
  })
})

describe('paceGap', () => {
  it('is positive when spending is ahead of the budget, negative when behind', () => {
    expect(paceGap(spendingPace(days({ 1: 45000 }), 300000, '2026-11-04'))).toBe(5000)
    expect(paceGap(spendingPace(days({ 1: 10000 }), 300000, '2026-11-04'))).toBe(-30000)
  })

  it('is null without a budget or without any elapsed day', () => {
    expect(paceGap(spendingPace(days({ 1: 45000 }), null, '2026-11-04'))).toBeNull()
    expect(paceGap(spendingPace(days({}), 300000, '2026-10-31'))).toBeNull()
  })
})
