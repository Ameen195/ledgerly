import type { Expense } from '../types/domain'
import { normalizeCategoryName } from './categories'
import { formatDayHeading, todayIso } from './dates'

export interface TransactionText {
  title: string
  /** Null when the title already says everything: no note, in a list with day headings. */
  subtitle: string | null
}

/**
 * The text for a transaction, wherever one is listed. The category appears
 * once: under the note, or as the title when there is no note. A note that only
 * repeats the category name counts as no note. `showDate` is for lists that
 * don't already show the day in a heading.
 */
export function transactionText(
  { note, date }: Pick<Expense, 'note' | 'date'>,
  categoryName: string,
  { showDate, today = todayIso() }: { showDate: boolean; today?: string },
): TransactionText {
  const day = showDate ? formatDayHeading(date, today) : null
  const ownNote = note.trim()
  if (ownNote === '' || normalizeCategoryName(ownNote) === normalizeCategoryName(categoryName)) return { title: categoryName, subtitle: day }
  return { title: ownNote, subtitle: day === null ? categoryName : `${categoryName} · ${day}` }
}
