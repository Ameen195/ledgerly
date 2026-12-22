/**
 * Money helpers. All amounts are stored as integers in the currency's minor
 * unit (paise for INR, cents for USD), so 1250.50 is stored as 125050.
 * Integers add up exactly; floats do not (0.1 + 0.2 !== 0.3).
 */

export interface CurrencyOption {
  code: string
  label: string
  /** Locale used for grouping, e.g. en-IN gives ₹1,25,000 (lakh grouping). */
  locale: string
}

/**
 * Only currencies with exactly 2 decimal places, so a stored minor-unit value
 * means the same number no matter which of these is selected.
 */
export const CURRENCIES: readonly CurrencyOption[] = [
  { code: 'INR', label: 'Indian Rupee', locale: 'en-IN' },
  { code: 'USD', label: 'US Dollar', locale: 'en-US' },
  { code: 'EUR', label: 'Euro', locale: 'en-IE' },
  { code: 'GBP', label: 'British Pound', locale: 'en-GB' },
  { code: 'AED', label: 'UAE Dirham', locale: 'en-AE' },
  { code: 'SGD', label: 'Singapore Dollar', locale: 'en-SG' },
  { code: 'AUD', label: 'Australian Dollar', locale: 'en-AU' },
  { code: 'CAD', label: 'Canadian Dollar', locale: 'en-CA' },
]

export const DEFAULT_CURRENCY = 'INR'
export const MINOR_UNITS_PER_MAJOR = 100
/** ₹1,000,000,000.00 — far above any personal expense, far below Number.MAX_SAFE_INTEGER. */
export const MAX_AMOUNT_MINOR = 100_000_000_000

export function isSupportedCurrency(code: string): boolean {
  return CURRENCIES.some((c) => c.code === code)
}

export function getCurrency(code: string): CurrencyOption {
  return CURRENCIES.find((c) => c.code === code) ?? (CURRENCIES[0] as CurrencyOption)
}

export type ParseAmountResult = { ok: true; value: number } | { ok: false; error: string }

/**
 * Parse a user-typed amount ("1,250.50", "99", ".5") into minor units.
 * Uses string arithmetic only, never parseFloat, so no rounding surprises.
 * Commas and spaces are treated as thousands separators.
 */
export function parseAmountToMinor(input: string): ParseAmountResult {
  const cleaned = input.trim().replace(/[,\s]/g, '')
  if (cleaned === '') return { ok: false, error: 'Enter an amount.' }
  if (cleaned.startsWith('-')) return { ok: false, error: 'Amount must be more than zero.' }

  const match = /^(\d*)(?:\.(\d*))?$/.exec(cleaned)
  if (!match || (match[1] === '' && (match[2] ?? '') === '')) {
    return { ok: false, error: 'Enter a valid number, like 1250.50.' }
  }

  const whole = match[1] || '0'
  const fraction = match[2] ?? ''
  if (fraction.length > 2) return { ok: false, error: 'Use at most 2 decimal places.' }
  // Reject absurdly long input before converting, to stay within safe integers.
  if (whole.replace(/^0+/, '').length > 12) return { ok: false, error: 'Amount is too large.' }

  const value = Number(whole) * MINOR_UNITS_PER_MAJOR + Number(fraction.padEnd(2, '0'))
  if (value > MAX_AMOUNT_MINOR) return { ok: false, error: 'Amount is too large.' }
  return { ok: true, value }
}

/** 125050 -> "1250.50": a plain, locale-free string for form inputs and CSV. */
export function minorToDecimalString(minor: number): string {
  const sign = minor < 0 ? '-' : ''
  const abs = Math.abs(Math.trunc(minor))
  const whole = Math.floor(abs / MINOR_UNITS_PER_MAJOR)
  const fraction = String(abs % MINOR_UNITS_PER_MAJOR).padStart(2, '0')
  return `${sign}${whole}.${fraction}`
}

const formatterCache = new Map<string, Intl.NumberFormat>()

type AmountStyle = 'whole' | 'decimal' | 'compact'

const DIGITS: Record<AmountStyle, Intl.NumberFormatOptions> = {
  whole: { minimumFractionDigits: 0, maximumFractionDigits: 0 },
  decimal: { minimumFractionDigits: 2, maximumFractionDigits: 2 },
  compact: { notation: 'compact', maximumFractionDigits: 1 },
}

function getFormatter(currency: string, style: AmountStyle): Intl.NumberFormat {
  const key = `${currency}|${style}`
  let formatter = formatterCache.get(key)
  if (!formatter) {
    const { code, locale } = getCurrency(currency)
    formatter = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: code,
      ...DIGITS[style],
    })
    formatterCache.set(key, formatter)
  }
  return formatter
}

/** Just the symbol, e.g. "₹" for INR (used as an input prefix). */
export function currencySymbol(currency: string): string {
  const part = getFormatter(currency, 'whole')
    .formatToParts(0)
    .find((p) => p.type === 'currency')
  return part?.value ?? currency
}

/**
 * Format minor units for display. Whole amounts drop the decimals ("₹1,250"),
 * anything else keeps both ("₹1,250.50"), so no amount is ever rounded.
 * `compact` gives short labels for chart axes, e.g. "₹1.3K".
 */
export function formatMinor(minor: number, currency: string, options: { compact?: boolean } = {}): string {
  const style = options.compact ? 'compact' : minor % MINOR_UNITS_PER_MAJOR === 0 ? 'whole' : 'decimal'
  return getFormatter(currency, style).format(minor / MINOR_UNITS_PER_MAJOR)
}

/**
 * For estimates such as "₹861/day": from 100 up, the paise suggest a precision
 * the figure doesn't have, so round down to a whole amount. Never use it on a
 * recorded amount or a total.
 */
export function roundDownEstimate(minor: number): number {
  return minor >= 100 * MINOR_UNITS_PER_MAJOR ? Math.floor(minor / MINOR_UNITS_PER_MAJOR) * MINOR_UNITS_PER_MAJOR : minor
}

export interface CurrencyChangePreviewRow {
  /** The stored value: identical before and after. */
  minor: number
  before: string
  after: string
}

/**
 * What a currency change does to amounts: the stored number stays the same
 * and only the symbol and formatting change. NO exchange rate is applied.
 */
export function currencyChangePreview(amountsMinor: readonly number[], from: string, to: string): CurrencyChangePreviewRow[] {
  return amountsMinor.map((minor) => ({ minor, before: formatMinor(minor, from), after: formatMinor(minor, to) }))
}
