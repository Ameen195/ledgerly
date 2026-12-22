import { describe, expect, it } from 'vitest'
import { transactionText } from './transactionText'

const text = (note: string, showDate: boolean, date = '2026-12-15') => transactionText({ note, date }, 'Food', { showDate, today: '2026-12-22' })

describe('transactionText with the date (Recent transactions)', () => {
  it('shows the category once, with only the date below, when there is no note', () => {
    expect(text('', true)).toEqual({ title: 'Food', subtitle: 'Tue, 15 Dec' })
    expect(text('   ', true)).toEqual({ title: 'Food', subtitle: 'Tue, 15 Dec' })
  })

  it('shows the note, with the category and date below', () => {
    expect(text('Lunch', true)).toEqual({ title: 'Lunch', subtitle: 'Food · Tue, 15 Dec' })
    expect(text('Lunch', true, '2026-12-22')).toEqual({ title: 'Lunch', subtitle: 'Food · Today' })
  })

  it('treats a note that is just the category name as no note, ignoring case', () => {
    for (const note of ['Food', 'food', ' FOOD ']) expect(text(note, true)).toEqual({ title: 'Food', subtitle: 'Tue, 15 Dec' })
  })

  it('keeps a note that only contains the category name', () => {
    expect(text('Food court', true)).toEqual({ title: 'Food court', subtitle: 'Food · Tue, 15 Dec' })
  })
})

describe('transactionText without the date (the Expenses page, grouped by day)', () => {
  it('shows only the category when there is no note', () => {
    expect(text('', false)).toEqual({ title: 'Food', subtitle: null })
  })

  it('shows the note, with just the category below', () => {
    expect(text('Lunch', false)).toEqual({ title: 'Lunch', subtitle: 'Food' })
  })

  it('treats a note that is just the category name as no note, ignoring case', () => {
    for (const note of ['Food', 'food', ' FOOD ']) expect(text(note, false)).toEqual({ title: 'Food', subtitle: null })
  })
})
