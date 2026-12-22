import { describe, expect, it } from 'vitest'
import {
  currencyChangePreview,
  currencySymbol,
  formatMinor,
  getCurrency,
  isSupportedCurrency,
  MAX_AMOUNT_MINOR,
  minorToDecimalString,
  parseAmountToMinor,
  roundDownEstimate,
} from './money'

describe('parseAmountToMinor', () => {
  it.each([
    ['1250.50', 125050],
    ['1250.5', 125050],
    ['1250', 125000],
    ['1250.', 125000],
    ['.5', 50],
    ['0.01', 1],
    ['1,25,000.75', 12500075],
    ['  99  ', 9900],
    ['0', 0],
  ])('parses %j as %i minor units', (input, expected) => {
    expect(parseAmountToMinor(input)).toEqual({ ok: true, value: expected })
  })

  it('never introduces float rounding errors', () => {
    // parseFloat('0.29') * 100 === 28.999999999999996
    expect(parseAmountToMinor('0.29')).toEqual({ ok: true, value: 29 })
    expect(parseAmountToMinor('1.10')).toEqual({ ok: true, value: 110 })
  })

  it('rejects empty input', () => {
    expect(parseAmountToMinor('   ')).toEqual({ ok: false, error: 'Enter an amount.' })
  })

  it('rejects negative amounts', () => {
    expect(parseAmountToMinor('-5')).toMatchObject({ ok: false, error: 'Amount must be more than zero.' })
  })

  it.each(['abc', '1.2.3', '12a', '.', '1e5', '₹100'])('rejects malformed input %j', (input) => {
    expect(parseAmountToMinor(input).ok).toBe(false)
  })

  it('rejects more than two decimal places', () => {
    expect(parseAmountToMinor('1.005')).toEqual({ ok: false, error: 'Use at most 2 decimal places.' })
  })

  it('rejects amounts above the maximum', () => {
    expect(parseAmountToMinor('1000000000.01')).toEqual({ ok: false, error: 'Amount is too large.' })
    expect(parseAmountToMinor('99999999999999999999')).toEqual({ ok: false, error: 'Amount is too large.' })
    expect(parseAmountToMinor('1000000000')).toEqual({ ok: true, value: MAX_AMOUNT_MINOR })
  })
})

describe('minorToDecimalString', () => {
  it.each([
    [125050, '1250.50'],
    [1, '0.01'],
    [0, '0.00'],
    [100, '1.00'],
    [-2550, '-25.50'],
  ])('formats %i as %j', (minor, expected) => {
    expect(minorToDecimalString(minor)).toBe(expected)
  })

  it('round-trips with parseAmountToMinor', () => {
    for (const minor of [0, 1, 99, 100, 123456789]) {
      expect(parseAmountToMinor(minorToDecimalString(minor))).toEqual({ ok: true, value: minor })
    }
  })
})

describe('formatMinor', () => {
  it('formats INR with Indian digit grouping', () => {
    expect(formatMinor(12500075, 'INR')).toBe('₹1,25,000.75')
  })

  it('formats USD with western grouping', () => {
    expect(formatMinor(125050, 'USD')).toBe('$1,250.50')
  })

  it('drops the decimals when the amount is whole', () => {
    expect(formatMinor(5000, 'INR')).toBe('₹50')
    expect(formatMinor(10000000, 'INR')).toBe('₹1,00,000')
    expect(formatMinor(0, 'INR')).toBe('₹0')
  })

  it('keeps both decimals when the amount is not whole', () => {
    expect(formatMinor(99850, 'INR')).toBe('₹998.50')
    expect(formatMinor(5, 'INR')).toBe('₹0.05')
    expect(formatMinor(-99850, 'INR')).toBe('-₹998.50')
  })

  it('supports compact notation for chart axes', () => {
    expect(formatMinor(150000, 'USD', { compact: true })).toBe('$1.5K')
  })
})

describe('roundDownEstimate', () => {
  it('drops the paise from 100 up and keeps them on small amounts', () => {
    expect(roundDownEstimate(86170)).toBe(86100)
    expect(roundDownEstimate(10000)).toBe(10000)
    expect(roundDownEstimate(9999)).toBe(9999)
    expect(roundDownEstimate(435)).toBe(435)
  })
})

describe('currency helpers', () => {
  it('returns the display symbol', () => {
    expect(currencySymbol('INR')).toBe('₹')
    expect(currencySymbol('USD')).toBe('$')
    expect(currencySymbol('EUR')).toBe('€')
  })

  it('knows supported currencies', () => {
    expect(isSupportedCurrency('INR')).toBe(true)
    expect(isSupportedCurrency('JPY')).toBe(false)
  })

  it('falls back to INR for unknown codes', () => {
    expect(getCurrency('XYZ').code).toBe('INR')
  })
})

describe('currencyChangePreview', () => {
  it('keeps the stored number and changes only the symbol (no conversion)', () => {
    const rows = currencyChangePreview([125050, 99], 'INR', 'USD')
    expect(rows).toEqual([
      { minor: 125050, before: '₹1,250.50', after: '$1,250.50' },
      { minor: 99, before: '₹0.99', after: '$0.99' },
    ])
  })
})
