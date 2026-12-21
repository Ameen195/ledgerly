import type { Budget, Category, Expense } from '../types/domain'
import { toCsv } from './csv'
import { toIsoDate } from './dates'
import { minorToDecimalString } from './money'
import { sortExpensesNewestFirst } from './filters'

/**
 * The JSON backup format. Versioned so future app versions can read old
 * backups (and refuse, clearly, backups from newer versions).
 *
 * Expenses reference categories by NAME, not id: ids are local to one
 * browser's database and would point at the wrong category elsewhere.
 */
export const EXPORT_APP_ID = 'ledgerly'
export const EXPORT_FORMAT_VERSION = 1

export interface ExportedCategory {
  name: string
  icon: string
  color: string
}

export interface ExportedExpense {
  date: string
  amountMinor: number
  category: string
  note: string
  createdAt: string
  updatedAt: string
}

export interface ExportFileV1 {
  app: typeof EXPORT_APP_ID
  formatVersion: typeof EXPORT_FORMAT_VERSION
  exportedAt: string
  /** ISO currency code the amounts are in. */
  currency: string
  categories: ExportedCategory[]
  budgets: Budget[]
  expenses: ExportedExpense[]
}

interface ExportInput {
  expenses: readonly Expense[]
  categories: readonly Category[]
  budgets: readonly Budget[]
  currency: string
  now?: Date
}

const UNKNOWN_CATEGORY = 'Other'

export function buildJsonExport({ expenses, categories, budgets, currency, now = new Date() }: ExportInput): ExportFileV1 {
  const names = new Map(categories.map((c) => [c.id, c.name]))
  return {
    app: EXPORT_APP_ID,
    formatVersion: EXPORT_FORMAT_VERSION,
    exportedAt: now.toISOString(),
    currency,
    categories: categories.map(({ name, icon, color }) => ({ name, icon, color })),
    budgets: budgets.map(({ month, limitMinor }) => ({ month, limitMinor })),
    // Oldest first reads naturally in a file.
    expenses: sortExpensesNewestFirst(expenses)
      .reverse()
      .map((e) => ({
        date: e.date,
        amountMinor: e.amountMinor,
        category: names.get(e.categoryId) ?? UNKNOWN_CATEGORY,
        note: e.note,
        createdAt: e.createdAt,
        updatedAt: e.updatedAt,
      })),
  }
}

export const CSV_HEADER = ['date', 'amount', 'category', 'note'] as const

/**
 * Spreadsheet-friendly CSV: one row per expense, amount as a plain decimal
 * ("1250.50", no symbol or grouping) so spreadsheets read it as a number.
 */
export function buildCsvExport(expenses: readonly Expense[], categories: readonly Category[]): string {
  const names = new Map(categories.map((c) => [c.id, c.name]))
  const rows = sortExpensesNewestFirst(expenses)
    .reverse()
    .map((e) => [e.date, minorToDecimalString(e.amountMinor), names.get(e.categoryId) ?? UNKNOWN_CATEGORY, e.note])
  return toCsv([[...CSV_HEADER], ...rows])
}

/** e.g. "ledgerly-backup-2026-12-21.json" */
export function exportFileName(kind: 'json' | 'csv', now: Date = new Date()): string {
  return kind === 'json' ? `ledgerly-backup-${toIsoDate(now)}.json` : `ledgerly-expenses-${toIsoDate(now)}.csv`
}
