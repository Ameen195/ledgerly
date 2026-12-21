import type { Category, Expense } from '../types/domain'
import { minorToDecimalString } from './money'

export interface ExpenseFilters {
  /** Free text: matches note, category name, or amount ("250" finds ₹250.00). */
  query: string
  /** Category id, or null for all categories. */
  categoryId: number | null
}

export function hasActiveFilters(filters: ExpenseFilters): boolean {
  return filters.query.trim() !== '' || filters.categoryId !== null
}

/**
 * Lower-cased search text per expense (note + category + amount), cached so a
 * search over thousands of expenses doesn't rebuild every string on each
 * keystroke. Keyed by the expense object, so entries vanish with the data; the
 * category name is stored alongside so renaming a category refreshes the text.
 */
const searchTextCache = new WeakMap<Expense, { categoryName: string; text: string }>()

function searchTextOf(expense: Expense, categoryName: string): string {
  const cached = searchTextCache.get(expense)
  if (cached && cached.categoryName === categoryName) return cached.text
  const text = [expense.note, categoryName, minorToDecimalString(expense.amountMinor)].join(' ').toLocaleLowerCase()
  searchTextCache.set(expense, { categoryName, text })
  return text
}

export function filterExpenses<T extends Expense>(
  expenses: readonly T[],
  filters: ExpenseFilters,
  categoriesById: ReadonlyMap<number, Pick<Category, 'name'>>,
): T[] {
  const terms = filters.query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean)

  return expenses.filter((expense) => {
    if (filters.categoryId !== null && expense.categoryId !== filters.categoryId) return false
    if (terms.length === 0) return true

    const haystack = searchTextOf(expense, categoriesById.get(expense.categoryId)?.name ?? '')
    // Every word must match somewhere ("food lunch" narrows, not widens).
    return terms.every((term) => haystack.includes(term))
  })
}

const descending = (a: string, b: string) => (a < b ? 1 : a > b ? -1 : 0)

/**
 * Newest first: by date, then most recently created within a day.
 * Dates (YYYY-MM-DD) and timestamps (ISO 8601) sort correctly as plain strings,
 * which is much faster than localeCompare on large lists.
 */
export function sortExpensesNewestFirst<T extends Expense>(expenses: readonly T[]): T[] {
  return [...expenses].sort((a, b) => descending(a.date, b.date) || descending(a.createdAt, b.createdAt))
}

export interface DateGroup<T extends Expense = Expense> {
  date: string
  totalMinor: number
  expenses: T[]
}

/** Group expenses by day (newest day first) with a subtotal per day. */
export function groupByDate<T extends Expense>(expenses: readonly T[]): DateGroup<T>[] {
  const groups: DateGroup<T>[] = []
  for (const expense of sortExpensesNewestFirst(expenses)) {
    const last = groups[groups.length - 1]
    if (last && last.date === expense.date) {
      last.expenses.push(expense)
      last.totalMinor += expense.amountMinor
    } else {
      groups.push({ date: expense.date, totalMinor: expense.amountMinor, expenses: [expense] })
    }
  }
  return groups
}

/**
 * Keep whole day groups until at least `limit` expenses are included, so a
 * long list renders in batches ("Show more") without ever splitting a day
 * (each day's total stays correct). Returns how many expenses are left out.
 */
export function takeWholeGroups<T extends Expense>(groups: readonly DateGroup<T>[], limit: number): { shown: DateGroup<T>[]; hiddenCount: number } {
  const shown: DateGroup<T>[] = []
  let count = 0
  let total = 0
  for (const group of groups) {
    total += group.expenses.length
    if (count < limit) {
      shown.push(group)
      count += group.expenses.length
    }
  }
  return { shown, hiddenCount: total - count }
}
