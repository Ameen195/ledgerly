import { DEFAULT_CATEGORIES, normalizeCategoryName } from '../lib/categories'
import { buildImportPlan, type ExistingData, type ImportMode, type ImportPlan, type ParsedImport } from '../lib/importPlan'
import type { Budget, Category, Expense } from '../types/domain'
import { db } from './db'
import { getCurrency, setMeta } from './repositories'

/**
 * Database side of import/export. The pure logic (parsing, validation,
 * planning, formats) is in src/lib; this file only reads and writes.
 */

const DEFAULT_NAMES = new Set(DEFAULT_CATEGORIES.map((c) => normalizeCategoryName(c.name)))

export interface DataSnapshot {
  expenses: Expense[]
  categories: Category[]
  budgets: Budget[]
  currency: string
}

/** Everything, read in one transaction so an export is internally consistent. */
export async function readSnapshot(): Promise<DataSnapshot> {
  return db.transaction('r', [db.expenses, db.categories, db.budgets, db.meta], async () => ({
    expenses: await db.expenses.toArray(),
    categories: await db.categories.toArray(),
    budgets: await db.budgets.toArray(),
    currency: await getCurrency(),
  }))
}

/** Remember when the user last downloaded a backup (drives the backup reminder). */
export async function recordBackup(now: Date = new Date()): Promise<void> {
  await setMeta('lastBackupAt', now.toISOString())
}

export async function snoozeBackupReminder(days: number, now: Date = new Date()): Promise<void> {
  await setMeta('backupReminderSnoozedUntil', new Date(now.getTime() + days * 86_400_000).toISOString())
}

export interface ImportResult {
  added: number
  duplicates: number
  invalid: number
  categoriesCreated: number
  budgetsWritten: number
  currencyChangedTo: string | null
}

/**
 * Apply an import in ONE read-write transaction. If anything throws (quota
 * full, a constraint, a bug), IndexedDB rolls the whole transaction back:
 * nothing is deleted and nothing half-imported is left behind.
 *
 * The plan is rebuilt inside the transaction from the data as it is now, so
 * a change made in another tab between preview and confirm can't cause
 * duplicates or point expenses at a category that no longer exists.
 */
export async function commitImport(parsed: ParsedImport, mode: ImportMode): Promise<ImportResult> {
  return db.transaction('rw', [db.expenses, db.categories, db.budgets, db.meta], async () => {
    const existing: ExistingData = {
      expenses: await db.expenses.toArray(),
      categories: await db.categories.toArray(),
      budgets: await db.budgets.toArray(),
      currency: await getCurrency(),
    }
    const plan: ImportPlan = buildImportPlan(parsed, existing, mode)
    if (plan.toAdd.length === 0 && mode === 'replace') {
      throw new Error('There are no valid expenses in this file, so nothing was replaced.')
    }

    const now = new Date().toISOString()

    if (mode === 'replace') {
      await db.expenses.clear()
      if (plan.fullRestore) {
        await db.categories.clear()
        await db.budgets.clear()
      }
    }

    if (plan.newCategories.length > 0) {
      await db.categories.bulkAdd(
        plan.newCategories.map((c) => ({
          name: c.name,
          icon: c.icon,
          color: c.color,
          isDefault: DEFAULT_NAMES.has(normalizeCategoryName(c.name)),
          isFallback: c.isFallback ?? false,
          createdAt: now,
        })),
      )
    }

    const idsByName = new Map<string, number>()
    for (const c of await db.categories.toArray()) {
      if (c.id !== undefined) idsByName.set(normalizeCategoryName(c.name), c.id)
    }

    await db.expenses.bulkAdd(
      plan.toAdd.map((row) => {
        const categoryId = idsByName.get(normalizeCategoryName(row.categoryName))
        // Cannot happen (the plan creates every missing category); throwing rolls everything back.
        if (categoryId === undefined) throw new Error(`Row ${row.row}: category “${row.categoryName}” could not be created.`)
        return {
          date: row.date,
          amountMinor: row.amountMinor,
          categoryId,
          note: row.note,
          createdAt: row.createdAt ?? now,
          updatedAt: row.updatedAt ?? row.createdAt ?? now,
        }
      }),
    )

    if (plan.budgets.length > 0) await db.budgets.bulkPut(plan.budgets)
    if (plan.currencyChange) await db.meta.put({ key: 'currency', value: plan.currencyChange.to })

    return {
      added: plan.toAdd.length,
      duplicates: plan.duplicates.length,
      invalid: plan.invalid.length,
      categoriesCreated: plan.newCategories.length,
      budgetsWritten: plan.budgets.length,
      currencyChangedTo: plan.currencyChange?.to ?? null,
    }
  })
}
