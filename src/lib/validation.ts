import { CATEGORY_ICON_KEYS, isCategoryIconKey, isHexColor, normalizeCategoryName } from './categories'
import { isValidIsoDate, todayIso } from './dates'
import { parseAmountToMinor } from './money'
import type { CategoryInput, ExpenseInput } from '../types/domain'

export const NOTE_MAX_LENGTH = 120
export const CATEGORY_NAME_MAX_LENGTH = 24
export const EARLIEST_DATE = '2000-01-01'

export type FieldErrors<K extends string> = Partial<Record<K, string>>
export type ValidationResult<T, K extends string> = { ok: true; value: T } | { ok: false; errors: FieldErrors<K> }

/* -------------------------------- Expense -------------------------------- */

/** Raw values exactly as they come from the form (strings). */
export interface ExpenseFormValues {
  amount: string
  categoryId: string
  note: string
  date: string
}

export type ExpenseField = keyof ExpenseFormValues

export interface ExpenseValidationContext {
  /** Ids of categories that currently exist. */
  categoryIds: ReadonlySet<number>
  /** "YYYY-MM-DD"; expenses cannot be dated after this. */
  today?: string
}

export function validateExpense(
  values: ExpenseFormValues,
  ctx: ExpenseValidationContext,
): ValidationResult<ExpenseInput, ExpenseField> {
  const errors: FieldErrors<ExpenseField> = {}
  const today = ctx.today ?? todayIso()

  const amount = parseAmountToMinor(values.amount)
  if (!amount.ok) errors.amount = amount.error
  else if (amount.value <= 0) errors.amount = 'Amount must be more than zero.'

  const categoryId = Number(values.categoryId)
  if (values.categoryId === '' || !Number.isInteger(categoryId)) errors.categoryId = 'Choose a category.'
  else if (!ctx.categoryIds.has(categoryId)) errors.categoryId = 'That category no longer exists. Choose another.'

  const note = values.note.trim()
  if (note.length > NOTE_MAX_LENGTH) errors.note = `Keep the note under ${NOTE_MAX_LENGTH} characters.`

  if (values.date === '') errors.date = 'Choose a date.'
  else if (!isValidIsoDate(values.date)) errors.date = 'Enter a valid date.'
  else if (values.date > today) errors.date = 'The date can’t be in the future.'
  else if (values.date < EARLIEST_DATE) errors.date = 'The date is too far in the past.'

  if (Object.keys(errors).length > 0 || !amount.ok) return { ok: false, errors }
  return { ok: true, value: { amountMinor: amount.value, categoryId, note, date: values.date } }
}

/* ------------------------------- Category -------------------------------- */

export type CategoryField = keyof CategoryInput

export interface CategoryValidationContext {
  /** Existing categories, to keep names unique (case-insensitive). */
  existing: ReadonlyArray<{ id?: number; name: string }>
  /** When editing, the category's own id (its current name is allowed). */
  editingId?: number
}

export function validateCategory(
  input: { name: string; icon: string; color: string },
  ctx: CategoryValidationContext,
): ValidationResult<CategoryInput, CategoryField> {
  const errors: FieldErrors<CategoryField> = {}
  const name = input.name.trim().replace(/\s+/g, ' ')

  if (name === '') errors.name = 'Enter a name.'
  else if (name.length > CATEGORY_NAME_MAX_LENGTH) errors.name = `Keep the name under ${CATEGORY_NAME_MAX_LENGTH} characters.`
  else {
    const key = normalizeCategoryName(name)
    const clash = ctx.existing.find((c) => c.id !== ctx.editingId && normalizeCategoryName(c.name) === key)
    if (clash) errors.name = `“${clash.name}” already exists.`
  }

  if (!isCategoryIconKey(input.icon)) errors.icon = `Choose one of the ${CATEGORY_ICON_KEYS.length} icons.`
  if (!isHexColor(input.color)) errors.color = 'Choose a colour.'

  if (Object.keys(errors).length > 0 || !isCategoryIconKey(input.icon)) return { ok: false, errors }
  return { ok: true, value: { name, icon: input.icon, color: input.color.toUpperCase() } }
}

/* -------------------------------- Budget --------------------------------- */

export function validateBudgetAmount(input: string): { ok: true; value: number } | { ok: false; error: string } {
  const parsed = parseAmountToMinor(input)
  if (!parsed.ok) return parsed
  if (parsed.value <= 0) return { ok: false, error: 'The budget must be more than zero.' }
  return parsed
}
