import { describe, expect, it } from 'vitest'
import { transactionText } from './transactionText'

describe('transactionText', () => {
  const text = (note: string, date = '2026-12-15') => transactionText({ note, date }, 'Food', '2026-12-22')

  it('shows the category once, with only the date below, when there is no note', () => {
    expect(text('')).toEqual({ title: 'Food', subtitle: 'Tue, 15 Dec' })
    expect(text('   ')).toEqual({ title: 'Food', subtitle: 'Tue, 15 Dec' })
  })

  it('shows the note, with the category and date below', () => {
    expect(text('Lunch')).toEqual({ title: 'Lunch', subtitle: 'Food · Tue, 15 Dec' })
    expect(text('Lunch', '2026-12-22')).toEqual({ title: 'Lunch', subtitle: 'Food · Today' })
  })

  it('treats a note that is just the category name as no note, ignoring case', () => {
    for (const note of ['Food', 'food', ' FOOD ']) expect(text(note)).toEqual({ title: 'Food', subtitle: 'Tue, 15 Dec' })
  })

  it('keeps a note that only contains the category name', () => {
    expect(text('Food court')).toEqual({ title: 'Food court', subtitle: 'Food · Tue, 15 Dec' })
  })
})
