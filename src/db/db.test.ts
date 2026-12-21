import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_CATEGORIES, FALLBACK_CATEGORY_NAME } from '../lib/categories'
import { DB_NAME, db, LedgerDatabase } from './db'
import {
  addCategory,
  addExpense,
  deleteCategory,
  deleteExpense,
  getCurrency,
  getMonthSpend,
  restoreExpense,
  saveBudget,
  setBudget,
  writeWithBudgetCheck,
  setCurrency,
  updateCategory,
  updateExpense,
} from './repositories'

beforeEach(async () => {
  // Fresh, empty database for every test.
  await db.delete({ disableAutoOpen: false })
  await db.open()
})

const otherId = async () => (await db.categories.where('name').equals(FALLBACK_CATEGORY_NAME).first())!.id!
const foodId = async () => (await db.categories.where('name').equals('Food').first())!.id!

describe('seeding', () => {
  it('creates the default categories and INR currency on first open', async () => {
    const categories = await db.categories.toArray()
    expect(categories.map((c) => c.name)).toEqual(DEFAULT_CATEGORIES.map((c) => c.name))
    expect(categories.every((c) => c.isDefault)).toBe(true)
    expect(categories.filter((c) => c.isFallback).map((c) => c.name)).toEqual([FALLBACK_CATEGORY_NAME])
    expect(await getCurrency()).toBe('INR')
  })

  it('does not seed again when the database is reopened', async () => {
    db.close({ disableAutoOpen: false })
    const second = new LedgerDatabase(DB_NAME)
    await second.open()
    expect(await second.categories.count()).toBe(DEFAULT_CATEGORIES.length)
    second.close()
  })
})

describe('expenses', () => {
  it('adds an expense with timestamps and a trimmed note', async () => {
    const id = await addExpense({ amountMinor: 125050, categoryId: await foodId(), note: '  Lunch  ', date: '2026-12-21' })
    const saved = await db.expenses.get(id)
    expect(saved).toMatchObject({ amountMinor: 125050, note: 'Lunch', date: '2026-12-21' })
    expect(saved?.createdAt).toBe(saved?.updatedAt)
  })

  it('updates an expense and bumps updatedAt only', async () => {
    const id = await addExpense({ amountMinor: 100, categoryId: await foodId(), note: '', date: '2026-12-01' })
    const before = (await db.expenses.get(id))!
    await new Promise((r) => setTimeout(r, 5))
    await updateExpense(id, { amountMinor: 200, categoryId: before.categoryId, note: 'x', date: '2026-12-02' })
    const after = (await db.expenses.get(id))!
    expect(after.amountMinor).toBe(200)
    expect(after.createdAt).toBe(before.createdAt)
    expect(after.updatedAt > before.updatedAt).toBe(true)
  })

  it('throws a clear error when updating a missing expense', async () => {
    await expect(updateExpense(9999, { amountMinor: 1, categoryId: 1, note: '', date: '2026-12-01' })).rejects.toThrow(
      /no longer exists/,
    )
  })

  it('restores a deleted expense with the same id (undo)', async () => {
    const id = await addExpense({ amountMinor: 500, categoryId: await foodId(), note: 'Tea', date: '2026-12-05' })
    const original = (await db.expenses.get(id))!
    await deleteExpense(id)
    expect(await db.expenses.get(id)).toBeUndefined()
    await restoreExpense(original)
    expect(await db.expenses.get(id)).toEqual(original)
  })
})

describe('categories', () => {
  it('enforces unique names', async () => {
    await expect(addCategory({ name: 'Food', icon: 'coffee', color: '#E07A5F' })).rejects.toThrow()
  })

  it('moves expenses to "Other" when a category is deleted', async () => {
    const id = await addCategory({ name: 'Pets', icon: 'paw-print', color: '#6BAF5B' })
    await addExpense({ amountMinor: 100, categoryId: id, note: '', date: '2026-12-01' })
    await addExpense({ amountMinor: 200, categoryId: id, note: '', date: '2026-12-02' })

    expect(await deleteCategory(id)).toBe(2)
    expect(await db.categories.get(id)).toBeUndefined()
    const other = await otherId()
    expect((await db.expenses.toArray()).every((e) => e.categoryId === other)).toBe(true)
  })

  it('refuses to delete the fallback category and changes nothing', async () => {
    const other = await otherId()
    await addExpense({ amountMinor: 100, categoryId: other, note: '', date: '2026-12-01' })
    await expect(deleteCategory(other)).rejects.toThrow(/cannot be deleted/)
    expect(await db.categories.get(other)).toBeDefined()
    expect(await db.expenses.count()).toBe(1)
  })

  it('never renames the fallback category', async () => {
    const other = await otherId()
    await updateCategory(other, { name: 'Misc', icon: 'gift', color: '#4FA8C9' })
    const updated = (await db.categories.get(other))!
    expect(updated.name).toBe(FALLBACK_CATEGORY_NAME)
    expect(updated.icon).toBe('gift')
  })
})

describe('budgets and meta', () => {
  it('stores default and per-month budgets', async () => {
    await setBudget('default', 5_000_000)
    await setBudget('2026-12', 7_500_000)
    await setBudget('2026-12', 8_000_000) // overwrite
    expect(await db.budgets.toArray()).toEqual([
      { month: '2026-12', limitMinor: 8_000_000 },
      { month: 'default', limitMinor: 5_000_000 },
    ])
  })

  it('saveBudget("every") sets the default and drops that month’s own budget', async () => {
    await setBudget('2026-12', 7_500_000)
    await saveBudget('every', '2026-12', 4_000_000)
    expect(await db.budgets.toArray()).toEqual([{ month: 'default', limitMinor: 4_000_000 }])
    await saveBudget('month', '2026-11', 1_000_000)
    expect(await db.budgets.get('2026-11')).toEqual({ month: '2026-11', limitMinor: 1_000_000 })
  })

  it('reports budget crossings around a write', async () => {
    await setBudget('default', 10_000)
    const food = await foodId()
    await addExpense({ amountMinor: 7_000, categoryId: food, note: '', date: '2026-12-01' })
    const warn = await writeWithBudgetCheck('2026-12', () =>
      addExpense({ amountMinor: 1_500, categoryId: food, note: '', date: '2026-12-02' }),
    )
    expect(warn).toEqual({ crossing: 'crossed-warning', afterMinor: 8_500, limitMinor: 10_000 })
    const over = await writeWithBudgetCheck('2026-12', () =>
      addExpense({ amountMinor: 2_000, categoryId: food, note: '', date: '2026-12-03' }),
    )
    expect(over.crossing).toBe('crossed-limit')
    expect(await getMonthSpend('2026-11')).toBe(0)
  })

  it('changes currency without touching stored amounts', async () => {
    const id = await addExpense({ amountMinor: 125050, categoryId: await foodId(), note: '', date: '2026-12-01' })
    await setCurrency('USD')
    expect(await getCurrency()).toBe('USD')
    expect((await db.expenses.get(id))!.amountMinor).toBe(125050)
  })

  it('rejects unsupported currencies', async () => {
    await expect(setCurrency('JPY')).rejects.toThrow(/Unsupported/)
    expect(await getCurrency()).toBe('INR')
  })
})
