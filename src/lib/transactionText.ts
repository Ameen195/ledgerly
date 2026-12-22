import type { Expense } from '../types/domain'
import { normalizeCategoryName } from './categories'
import { formatDayHeading, todayIso } from './dates'

export interface TransactionText {
  title: string
  subtitle: string
}

/**
 * The two lines of text for a transaction, wherever one is listed. The category
 * appears once: under the note, or as the title when there is no note. A note
 * that only repeats the category name counts as no note.
 */
export function transactionText({ note, date }: Pick<Expense, 'note' | 'date'>, categoryName: string, today: string = todayIso()): TransactionText {
  const day = formatDayHeading(date, today)
  const ownNote = note.trim()
  if (ownNote === '' || normalizeCategoryName(ownNote) === normalizeCategoryName(categoryName)) return { title: categoryName, subtitle: day }
  return { title: ownNote, subtitle: `${categoryName} · ${day}` }
}
