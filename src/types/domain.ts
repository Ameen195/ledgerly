/**
 * Domain types shared by the database, pure logic and UI.
 * Dates are plain strings so they are timezone-safe and sort correctly:
 *   - `date`      "YYYY-MM-DD"  (the calendar day the money was spent)
 *   - `month`     "YYYY-MM"
 *   - timestamps  ISO 8601, e.g. "2026-12-21T10:15:00.000Z"
 */

import type { CategoryIconKey } from '../lib/categories'

export interface Expense {
  id?: number
  /** Integer amount in the currency's minor unit (paise for INR). */
  amountMinor: number
  categoryId: number
  note: string
  date: string
  createdAt: string
  updatedAt: string
}

/** The fields a user edits; ids and timestamps are managed by the repository. */
export type ExpenseInput = Pick<Expense, 'amountMinor' | 'categoryId' | 'note' | 'date'>

export interface Category {
  id?: number
  name: string
  icon: CategoryIconKey
  /** Hex colour from the category palette. */
  color: string
  /** Seeded on first run (as opposed to created by the user). */
  isDefault: boolean
  /** The "Other" category: receives expenses when a category is deleted; cannot be deleted. */
  isFallback: boolean
  createdAt: string
}

export type CategoryInput = Pick<Category, 'name' | 'icon' | 'color'>

/** Key used for the budget that applies to every month without its own override. */
export const DEFAULT_BUDGET_KEY = 'default'

export interface Budget {
  /** "YYYY-MM" for a single month, or "default". */
  month: string
  /** Integer limit in minor units. */
  limitMinor: number
}

/** App-level facts about the stored data, kept in the `meta` table. */
export interface MetaRecord {
  key: MetaKey
  value: string
}

export type MetaKey =
  /** ISO currency code describing every stored amount, e.g. "INR". */
  | 'currency'
  /** ISO timestamp of the last successful export. */
  | 'lastBackupAt'
  /** ISO timestamp until which the backup reminder stays hidden. */
  | 'backupReminderSnoozedUntil'
  /** "true" once we have asked the browser for persistent storage. */
  | 'persistRequested'
