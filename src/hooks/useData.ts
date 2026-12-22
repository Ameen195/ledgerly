import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo } from 'react'
import { db } from '../db/db'
import { countExpensesByCategory, getCurrency } from '../db/repositories'
import { monthRange } from '../lib/dates'
import { DEFAULT_CURRENCY } from '../lib/money'
import type { Budget, Category, Expense } from '../types/domain'

/**
 * Live queries: each hook re-runs automatically whenever the tables it read
 * change (in this tab or another), so the UI never shows stale data.
 * `undefined` means "still loading"; components show a skeleton for it.
 */

export type StoredCategory = Category & { id: number }
export type StoredExpense = Expense & { id: number }

/** Categories in seed/creation order, with "Other" always last. */
export function useCategories(): StoredCategory[] | undefined {
  return useLiveQuery(async () => {
    const all = (await db.categories.toArray()) as StoredCategory[]
    return all.sort((a, b) => Number(a.isFallback) - Number(b.isFallback) || a.id - b.id)
  }, [])
}

export function useCategoryMap(categories: StoredCategory[] | undefined): Map<number, StoredCategory> {
  return useMemo(() => new Map((categories ?? []).map((c) => [c.id, c])), [categories])
}

/** The saved currency, or undefined while it loads (pages wait for it to avoid a ₹ → $ flicker). */
export function useStoredCurrency(): string | undefined {
  return useLiveQuery(() => getCurrency(), [])
}

/** The saved currency, falling back to the default while loading. */
export function useCurrency(): string {
  return useStoredCurrency() ?? DEFAULT_CURRENCY
}

/** Live: how many expenses use each category (index-only counts). */
export function useCategoryUsage(): Map<number, number> | undefined {
  return useLiveQuery(async () => {
    const ids = (await db.categories.toCollection().primaryKeys()) as number[]
    return countExpensesByCategory(ids)
  }, [])
}

/** Expenses dated within one month ("YYYY-MM"), using the `date` index. */
export function useExpensesInMonth(month: string): StoredExpense[] | undefined {
  return useLiveQuery(() => {
    const { start, end } = monthRange(month)
    return db.expenses.where('date').between(start, end, true, true).toArray() as Promise<StoredExpense[]>
  }, [month])
}

/** Every expense (used when searching across all months). */
export function useAllExpenses(enabled = true): StoredExpense[] | undefined {
  return useLiveQuery(
    () => (enabled ? (db.expenses.toArray() as Promise<StoredExpense[]>) : Promise.resolve(undefined)),
    [enabled],
  )
}

export function useExpense(id: number | null): StoredExpense | null | undefined {
  return useLiveQuery(
    async () => (id === null ? null : (((await db.expenses.get(id)) as StoredExpense | undefined) ?? null)),
    [id],
  )
}

/**
 * Most recent expenses (by date, then newest first). The `date` index returns
 * ties in primary-key order, and ids grow over time, so reverse() gives newest first.
 */
export function useRecentExpenses(limit: number): StoredExpense[] | undefined {
  return useLiveQuery(
    () => db.expenses.orderBy('date').reverse().limit(limit).toArray() as Promise<StoredExpense[]>,
    [limit],
  )
}

/** Date of the oldest expense, or null when there are none (one index lookup). */
export function useFirstExpenseDate(): string | null | undefined {
  return useLiveQuery(async () => (await db.expenses.orderBy('date').first())?.date ?? null, [])
}

export function useBudgets(): Budget[] | undefined {
  return useLiveQuery(() => db.budgets.toArray(), [])
}

export function useExpenseCount(): number | undefined {
  return useLiveQuery(() => db.expenses.count(), [])
}
