import { describe, expect, it } from 'vitest'
import { validateBudgetAmount, validateCategory, validateExpense, type ExpenseFormValues } from './validation'

const ctx = { categoryIds: new Set([1, 2]), today: '2026-12-21' }
const valid: ExpenseFormValues = { amount: '250.50', categoryId: '1', note: '  Lunch  ', date: '2026-12-21' }

describe('validateExpense', () => {
  it('returns clean, typed values for valid input', () => {
    expect(validateExpense(valid, ctx)).toEqual({
      ok: true,
      value: { amountMinor: 25050, categoryId: 1, note: 'Lunch', date: '2026-12-21' },
    })
  })

  it('allows an empty note', () => {
    expect(validateExpense({ ...valid, note: '' }, ctx).ok).toBe(true)
  })

  it.each([
    ['', 'Enter an amount.'],
    ['0', 'Amount must be more than zero.'],
    ['-3', 'Amount must be more than zero.'],
    ['abc', 'Enter a valid number, like 1250.50.'],
  ])('rejects amount %j', (amount, message) => {
    expect(validateExpense({ ...valid, amount }, ctx)).toEqual({ ok: false, errors: { amount: message } })
  })

  it('requires an existing category', () => {
    expect(validateExpense({ ...valid, categoryId: '' }, ctx)).toMatchObject({ errors: { categoryId: 'Choose a category.' } })
    expect(validateExpense({ ...valid, categoryId: '9' }, ctx)).toMatchObject({
      errors: { categoryId: expect.stringContaining('no longer exists') },
    })
  })

  it('limits note length', () => {
    expect(validateExpense({ ...valid, note: 'x'.repeat(121) }, ctx)).toMatchObject({ ok: false })
    expect(validateExpense({ ...valid, note: 'x'.repeat(120) }, ctx).ok).toBe(true)
  })

  it.each([
    ['', 'Choose a date.'],
    ['2026-02-30', 'Enter a valid date.'],
    ['2026-12-22', 'The date can’t be in the future.'],
    ['1999-12-31', 'The date is too far in the past.'],
  ])('rejects date %j', (date, message) => {
    expect(validateExpense({ ...valid, date }, ctx)).toEqual({ ok: false, errors: { date: message } })
  })

  it('reports every invalid field at once', () => {
    const result = validateExpense({ amount: '', categoryId: '', note: '', date: '' }, ctx)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(Object.keys(result.errors).sort()).toEqual(['amount', 'categoryId', 'date'])
  })
})

describe('validateCategory', () => {
  const existing = [
    { id: 1, name: 'Food' },
    { id: 2, name: 'Travel' },
  ]

  it('normalises whitespace and colour case', () => {
    expect(validateCategory({ name: '  Pet   care ', icon: 'paw-print', color: '#6baf5b' }, { existing })).toEqual({
      ok: true,
      value: { name: 'Pet care', icon: 'paw-print', color: '#6BAF5B' },
    })
  })

  it('rejects duplicate names case-insensitively', () => {
    expect(validateCategory({ name: 'food', icon: 'coffee', color: '#E07A5F' }, { existing })).toMatchObject({
      errors: { name: '“Food” already exists.' },
    })
  })

  it('allows keeping your own name while editing', () => {
    expect(validateCategory({ name: 'Food', icon: 'coffee', color: '#E07A5F' }, { existing, editingId: 1 }).ok).toBe(true)
  })

  it('rejects empty and long names, unknown icons and bad colours', () => {
    const result = validateCategory({ name: '', icon: 'rocket', color: 'red' }, { existing })
    expect(result).toMatchObject({ ok: false, errors: { name: 'Enter a name.' } })
    if (!result.ok) expect(Object.keys(result.errors).sort()).toEqual(['color', 'icon', 'name'])
    expect(validateCategory({ name: 'x'.repeat(25), icon: 'gift', color: '#E07A5F' }, { existing }).ok).toBe(false)
  })
})

describe('validateBudgetAmount', () => {
  it('parses positive amounts and rejects zero', () => {
    expect(validateBudgetAmount('50,000')).toEqual({ ok: true, value: 5_000_000 })
    expect(validateBudgetAmount('0')).toEqual({ ok: false, error: 'The budget must be more than zero.' })
  })
})
