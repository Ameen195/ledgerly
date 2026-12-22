import { describe, expect, it } from 'vitest'
import {
  currentMonth,
  daysInMonth,
  formatDayHeading,
  formatMonthLabel,
  formatDayRange,
  formatShortDate,
  isValidIsoDate,
  isValidMonth,
  monthOf,
  monthRange,
  shiftMonth,
  toIsoDate,
} from './dates'

describe('toIsoDate / currentMonth', () => {
  it('uses the local calendar date, zero-padded', () => {
    expect(toIsoDate(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
    expect(currentMonth(new Date(2026, 11, 31))).toBe('2026-12')
  })
})

describe('isValidIsoDate', () => {
  it.each(['2026-12-21', '2024-02-29', '2000-01-01'])('accepts %s', (d) => expect(isValidIsoDate(d)).toBe(true))
  it.each(['2026-02-29', '2026-13-01', '2026-04-31', '2026-1-5', '21-12-2026', '', null, 20261221])(
    'rejects %j',
    (d) => expect(isValidIsoDate(d)).toBe(false),
  )
})

describe('isValidMonth', () => {
  it('accepts YYYY-MM only', () => {
    expect(isValidMonth('2026-12')).toBe(true)
    expect(isValidMonth('2026-00')).toBe(false)
    expect(isValidMonth('2026-13')).toBe(false)
    expect(isValidMonth('2026-12-01')).toBe(false)
  })
})

describe('month helpers', () => {
  it('extracts the month of a date', () => expect(monthOf('2026-12-21')).toBe('2026-12'))

  it('knows month lengths including leap years', () => {
    expect(daysInMonth('2024-02')).toBe(29)
    expect(daysInMonth('2026-02')).toBe(28)
    expect(daysInMonth('2026-04')).toBe(30)
    expect(daysInMonth('2026-12')).toBe(31)
  })

  it('builds inclusive month ranges', () => {
    expect(monthRange('2026-02')).toEqual({ start: '2026-02-01', end: '2026-02-28' })
  })

  it('shifts across year boundaries', () => {
    expect(shiftMonth('2026-12', 1)).toBe('2027-01')
    expect(shiftMonth('2026-01', -1)).toBe('2025-12')
    expect(shiftMonth('2026-05', -17)).toBe('2024-12')
  })
})

describe('formatting', () => {
  it('formats month labels', () => expect(formatMonthLabel('2026-12')).toBe('December 2026'))

  it('labels today and yesterday', () => {
    expect(formatDayHeading('2026-12-21', '2026-12-21')).toBe('Today')
    expect(formatDayHeading('2026-12-20', '2026-12-21')).toBe('Yesterday')
    expect(formatDayHeading('2025-12-31', '2026-01-01')).toBe('Yesterday')
  })

  it('omits the year for dates in the current year only', () => {
    // Exact punctuation comes from the ICU locale data, so assert on the parts we control.
    const sameYear = formatDayHeading('2026-12-15', '2026-12-21')
    expect(sameYear).toMatch(/^Tue, 15 Dec$/)
    const otherYear = formatDayHeading('2025-12-15', '2026-12-21')
    expect(otherYear).toMatch(/^Mon, 15 Dec/)
    expect(otherYear).toContain('2025')
  })

  it('formats short dates', () => expect(formatShortDate('2026-12-05')).toBe('5 Dec 2026'))

  it('formats the first days of a month as a range, or as one day', () => {
    expect(formatDayRange('2026-11', 22)).toBe('1–22 Nov')
    expect(formatDayRange('2026-12', 1)).toBe('1 Dec')
  })
})
