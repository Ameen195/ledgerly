import { detectBudgetCrossing, resolveBudget, type BudgetCrossing } from '../lib/budget'
import { FALLBACK_CATEGORY_NAME } from '../lib/categories'
import { monthRange } from '../lib/dates'
import { DEFAULT_CURRENCY, isSupportedCurrency } from '../lib/money'
import { DEFAULT_BUDGET_KEY, type Category, type CategoryInput, type Expense, type ExpenseInput, type MetaKey } from '../types/domain'
import { db } from './db'

/**
 * Repositories: the only place the UI writes to IndexedDB.
 * Inputs are assumed to be validated already (see src/lib/validation.ts).
 * Reads for the UI go through live-query hooks (src/hooks), which re-render
 * automatically when any of these writes happen.
 */

const nowIso = () => new Date().toISOString()

/** Auto-increment keys are always set after add(); this narrows Dexie's `number | undefined`. */
function requireId(id: number | undefined): number {
  if (id === undefined) throw new Error('The database did not return an id for the new record.')
  return id
}

/* ------------------------------- Expenses -------------------------------- */

export async function addExpense(input: ExpenseInput): Promise<number> {
  const timestamp = nowIso()
  return requireId(
    await db.expenses.add({ ...input, note: input.note.trim(), createdAt: timestamp, updatedAt: timestamp }),
  )
}

export async function updateExpense(id: number, input: ExpenseInput): Promise<void> {
  const changed = await db.expenses.update(id, { ...input, note: input.note.trim(), updatedAt: nowIso() })
  if (changed === 0) throw new Error('This expense no longer exists. It may have been deleted in another tab.')
}

export async function deleteExpense(id: number): Promise<void> {
  await db.expenses.delete(id)
}

/** Re-insert a deleted expense exactly as it was (used by "Undo"). */
export async function restoreExpense(expense: Expense): Promise<void> {
  await db.expenses.put(expense)
}

/* ------------------------------ Categories ------------------------------- */

export async function addCategory(input: CategoryInput): Promise<number> {
  return requireId(
    await db.categories.add({
      ...input,
      name: input.name.trim(),
      isDefault: false,
      isFallback: false,
      createdAt: nowIso(),
    }),
  )
}

export async function updateCategory(id: number, input: CategoryInput): Promise<void> {
  const existing = await db.categories.get(id)
  if (!existing) throw new Error('This category no longer exists.')
  // The fallback keeps its name so it can always be found again.
  const name = existing.isFallback ? existing.name : input.name.trim()
  await db.categories.update(id, { ...input, name })
}

/** The "Other" category. Recreated if it is somehow missing. */
export async function getFallbackCategory(): Promise<Category & { id: number }> {
  const found = await db.categories.filter((c) => c.isFallback).first()
  if (found?.id !== undefined) return found as Category & { id: number }
  const fallback: Category = {
    name: FALLBACK_CATEGORY_NAME,
    icon: 'circle-ellipsis',
    color: '#8A94A3',
    isDefault: true,
    isFallback: true,
    createdAt: nowIso(),
  }
  const id = requireId(await db.categories.add(fallback))
  return { ...fallback, id }
}

/**
 * Delete a category, first moving its expenses to `reassignToId` (default:
 * the fallback "Other"). One transaction: the move and the delete both
 * happen or neither does, so no expense is ever left pointing at a
 * category that doesn't exist. Returns how many expenses were moved.
 */
export async function deleteCategory(id: number, reassignToId?: number): Promise<number> {
  return db.transaction('rw', db.categories, db.expenses, async () => {
    const category = await db.categories.get(id)
    if (!category) return 0
    if (category.isFallback) throw new Error(`"${category.name}" cannot be deleted. It collects uncategorised expenses.`)
    if (reassignToId === id) throw new Error('Choose a different category to move the expenses to.')

    let targetId: number
    if (reassignToId === undefined) {
      targetId = (await getFallbackCategory()).id
    } else {
      if (!(await db.categories.get(reassignToId))) {
        throw new Error('The category chosen for these expenses no longer exists. Choose another.')
      }
      targetId = reassignToId
    }

    const moved = await db.expenses.where('categoryId').equals(id).modify({ categoryId: targetId, updatedAt: nowIso() })
    await db.categories.delete(id)
    return moved
  })
}

/** Number of expenses per category id (index-only counts; categories with none are 0). */
export async function countExpensesByCategory(categoryIds: readonly number[]): Promise<Map<number, number>> {
  const counts = await Promise.all(categoryIds.map((id) => db.expenses.where('categoryId').equals(id).count()))
  return new Map(categoryIds.map((id, i) => [id, counts[i] ?? 0]))
}

export async function countExpensesInCategory(id: number): Promise<number> {
  return db.expenses.where('categoryId').equals(id).count()
}

/* -------------------------------- Budgets -------------------------------- */

/** Set the budget for one month ("YYYY-MM") or the default ("default"). */
export async function setBudget(month: string, limitMinor: number): Promise<void> {
  await db.budgets.put({ month, limitMinor })
}

/**
 * Save a budget from the budget dialog. "every" sets the default budget and
 * drops this month's own budget so the new default applies; both in one transaction.
 */
export async function saveBudget(scope: 'every' | 'month', month: string, limitMinor: number): Promise<void> {
  await db.transaction('rw', db.budgets, async () => {
    if (scope === 'every') {
      await db.budgets.put({ month: DEFAULT_BUDGET_KEY, limitMinor })
      await db.budgets.delete(month)
    } else {
      await db.budgets.put({ month, limitMinor })
    }
  })
}

export async function removeBudget(month: string): Promise<void> {
  await db.budgets.delete(month)
}

/** Total spent in a month ("YYYY-MM"), read straight from the date index. */
export async function getMonthSpend(month: string): Promise<number> {
  const { start, end } = monthRange(month)
  let total = 0
  await db.expenses
    .where('date')
    .between(start, end, true, true)
    .each((e) => {
      total += e.amountMinor
    })
  return total
}

/**
 * Run a write that changes a month's spending and report whether it pushed
 * the month past its budget's warning threshold or limit.
 */
export async function writeWithBudgetCheck(
  month: string,
  write: () => Promise<unknown>,
): Promise<{ crossing: BudgetCrossing; afterMinor: number; limitMinor: number | null }> {
  const before = await getMonthSpend(month)
  await write()
  const after = await getMonthSpend(month)
  const budget = resolveBudget(await db.budgets.toArray(), month)
  return {
    crossing: budget ? detectBudgetCrossing(before, after, budget.limitMinor) : null,
    afterMinor: after,
    limitMinor: budget?.limitMinor ?? null,
  }
}

/* ---------------------------------- Meta --------------------------------- */

export async function getMeta(key: MetaKey): Promise<string | undefined> {
  return (await db.meta.get(key))?.value
}

export async function setMeta(key: MetaKey, value: string): Promise<void> {
  await db.meta.put({ key, value })
}

export async function getCurrency(): Promise<string> {
  const value = await getMeta('currency')
  return value && isSupportedCurrency(value) ? value : DEFAULT_CURRENCY
}

/**
 * Change the display currency. Stored amounts are NOT converted:
 * 125050 stays 125050, it just shows as $1,250.50 instead of ₹1,250.50.
 */
export async function setCurrency(code: string): Promise<void> {
  if (!isSupportedCurrency(code)) throw new Error(`Unsupported currency: ${code}`)
  await setMeta('currency', code)
}
