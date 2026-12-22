/**
 * Date helpers working on plain strings:
 *   date  "YYYY-MM-DD"   month  "YYYY-MM"
 * Strings avoid timezone bugs: "2026-12-21" is the same day everywhere,
 * whereas `new Date("2026-12-21")` is UTC midnight and can show as the 20th.
 */

const DISPLAY_LOCALE = 'en-IN'

const pad = (n: number) => String(n).padStart(2, '0')

/** Local calendar date of a Date object, e.g. "2026-12-21". */
export function toIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function todayIso(now: Date = new Date()): string {
  return toIsoDate(now)
}

/** "2026-12-21" -> "2026-12" */
export function monthOf(date: string): string {
  return date.slice(0, 7)
}

export function currentMonth(now: Date = new Date()): string {
  return monthOf(toIsoDate(now))
}

/** True for real calendar dates only ("2026-02-30" is false). */
export function isValidIsoDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [y, m, d] = value.split('-').map(Number) as [number, number, number]
  const date = new Date(y, m - 1, d)
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d
}

export function isValidMonth(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(value)
}

/** Parse "YYYY-MM-DD" as a local date at noon (noon is safe from DST edges). */
export function parseIsoDate(date: string): Date {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number]
  return new Date(y, m - 1, d, 12)
}

export function daysInMonth(month: string): number {
  const [y, m] = month.split('-').map(Number) as [number, number]
  return new Date(y, m, 0).getDate()
}

/** First and last day of a month, inclusive: "2026-02" -> 2026-02-01 .. 2026-02-28 */
export function monthRange(month: string): { start: string; end: string } {
  return { start: `${month}-01`, end: `${month}-${pad(daysInMonth(month))}` }
}

/** shiftMonth("2026-12", 1) -> "2027-01" */
export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split('-').map(Number) as [number, number]
  const date = new Date(y, m - 1 + delta, 1)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`
}

/** "2026-12" -> "December 2026" */
export function formatMonthLabel(month: string): string {
  return new Intl.DateTimeFormat(DISPLAY_LOCALE, { month: 'long', year: 'numeric' }).format(parseIsoDate(`${month}-01`))
}

/** "2026-12" -> "Dec" (for compact labels) */
export function formatMonthShort(month: string): string {
  return new Intl.DateTimeFormat(DISPLAY_LOCALE, { month: 'short' }).format(parseIsoDate(`${month}-01`))
}

/** "Today", "Yesterday", "Mon, 15 Dec", or "Mon, 15 Dec 2025" for other years. */
export function formatDayHeading(date: string, today: string = todayIso()): string {
  if (date === today) return 'Today'
  const yesterday = toIsoDate(new Date(parseIsoDate(today).getTime() - 86_400_000))
  if (date === yesterday) return 'Yesterday'
  const sameYear = date.slice(0, 4) === today.slice(0, 4)
  return new Intl.DateTimeFormat(DISPLAY_LOCALE, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
  }).format(parseIsoDate(date))
}

/** "2026-12-05" -> "5 Dec" (where the year is already clear) */
export function formatDayMonth(date: string): string {
  return new Intl.DateTimeFormat(DISPLAY_LOCALE, { day: 'numeric', month: 'short' }).format(parseIsoDate(date))
}

/** The first days of a month: ("2026-11", 22) -> "1–22 Nov" */
export function formatDayRange(month: string, throughDay: number): string {
  return `${throughDay > 1 ? `1–${throughDay}` : '1'} ${formatMonthShort(month)}`
}

/** "2026-12-05" -> "5 Dec 2026" */
export function formatShortDate(date: string): string {
  return new Intl.DateTimeFormat(DISPLAY_LOCALE, { day: 'numeric', month: 'short', year: 'numeric' }).format(
    parseIsoDate(date),
  )
}
