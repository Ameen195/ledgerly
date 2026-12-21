import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { FALLBACK_CATEGORY_NAME } from '../lib/categories'
import { readSnapshot } from './dataTransfer'
import { db } from './db'
import {
  addCategory,
  addExpense,
  countExpensesByCategory,
  deleteCategory,
  getCurrency,
  saveBudget,
  setCurrency,
  updateCategory,
} from './repositories'

beforeEach(async () => {
  await db.delete({ disableAutoOpen: false })
  await db.open()
})

const idOf = async (name: string) => (await db.categories.where('name').equals(name).first())!.id!

/** Every expense must point at a category that exists. */
async function expectNoOrphans() {
  const categoryIds = new Set((await db.categories.toArray()).map((c) => c.id))
  const orphans = (await db.expenses.toArray()).filter((e) => !categoryIds.has(e.categoryId))
  expect(orphans).toEqual([])
}

describe('category management', () => {
  it('creates and edits a category', async () => {
    const id = await addCategory({ name: 'Pets', icon: 'paw-print', color: '#6BAF5B' })
    await updateCategory(id, { name: 'Pet care', icon: 'heart-pulse', color: '#D96C9A' })
    expect(await db.categories.get(id)).toMatchObject({ name: 'Pet care', icon: 'heart-pulse', color: '#D96C9A', isDefault: false, isFallback: false })
  })

  it('deleting moves expenses to the chosen category, in one step', async () => {
    const pets = await addCategory({ name: 'Pets', icon: 'paw-print', color: '#6BAF5B' })
    const health = await idOf('Health')
    await addExpense({ amountMinor: 100, categoryId: pets, note: 'food', date: '2026-12-01' })
    await addExpense({ amountMinor: 200, categoryId: pets, note: 'vet', date: '2026-12-02' })
    await addExpense({ amountMinor: 300, categoryId: health, note: 'mine', date: '2026-12-03' })

    expect(await deleteCategory(pets, health)).toBe(2)
    expect(await db.categories.get(pets)).toBeUndefined()
    const counts = await countExpensesByCategory([health])
    expect(counts.get(health)).toBe(3)
    // Amounts, notes and dates are untouched; only the category changed.
    expect((await db.expenses.toArray()).map((e) => [e.amountMinor, e.note, e.date])).toEqual([
      [100, 'food', '2026-12-01'],
      [200, 'vet', '2026-12-02'],
      [300, 'mine', '2026-12-03'],
    ])
    await expectNoOrphans()
  })

  it('defaults to moving expenses to "Other"', async () => {
    const pets = await addCategory({ name: 'Pets', icon: 'paw-print', color: '#6BAF5B' })
    await addExpense({ amountMinor: 100, categoryId: pets, note: '', date: '2026-12-01' })
    await deleteCategory(pets)
    expect((await db.expenses.toArray())[0]!.categoryId).toBe(await idOf(FALLBACK_CATEGORY_NAME))
    await expectNoOrphans()
  })

  it('changes nothing when the target category is missing or is the same category', async () => {
    const pets = await addCategory({ name: 'Pets', icon: 'paw-print', color: '#6BAF5B' })
    await addExpense({ amountMinor: 100, categoryId: pets, note: '', date: '2026-12-01' })
    const before = await readSnapshot()

    await expect(deleteCategory(pets, 9999)).rejects.toThrow(/no longer exists/)
    await expect(deleteCategory(pets, pets)).rejects.toThrow(/different category/)

    expect(await readSnapshot()).toEqual(before)
  })

  it('deleting an unused category moves nothing', async () => {
    const pets = await addCategory({ name: 'Pets', icon: 'paw-print', color: '#6BAF5B' })
    expect(await deleteCategory(pets, await idOf('Food'))).toBe(0)
    expect(await db.categories.get(pets)).toBeUndefined()
  })

  it('counts expenses per category, including zero', async () => {
    const food = await idOf('Food')
    const bills = await idOf('Bills')
    await addExpense({ amountMinor: 1, categoryId: food, note: '', date: '2026-12-01' })
    await addExpense({ amountMinor: 2, categoryId: food, note: '', date: '2026-12-02' })
    const counts = await countExpensesByCategory([food, bills])
    expect([counts.get(food), counts.get(bills)]).toEqual([2, 0])
  })
})

describe('currency change', () => {
  it('never converts expenses or budgets: only the currency code changes', async () => {
    await addExpense({ amountMinor: 125050, categoryId: await idOf('Food'), note: '', date: '2026-12-01' })
    await saveBudget('every', '2026-12', 2_000_000)
    await saveBudget('month', '2026-11', 1_500_000)
    const before = await readSnapshot()

    await setCurrency('USD')
    await setCurrency('EUR')

    const after = await readSnapshot()
    expect(after.currency).toBe('EUR')
    expect(after.expenses).toEqual(before.expenses) // same amounts, same updatedAt
    expect(after.budgets).toEqual(before.budgets)
    expect(after.categories).toEqual(before.categories)
  })

  it('rejects an unsupported code and keeps the current one', async () => {
    await setCurrency('GBP')
    await expect(setCurrency('XYZ')).rejects.toThrow()
    expect(await getCurrency()).toBe('GBP')
  })
})
