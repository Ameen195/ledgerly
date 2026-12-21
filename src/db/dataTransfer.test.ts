import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { buildCsvExport, buildJsonExport } from '../lib/exportFormat'
import { parseImportText, type ParsedImport } from '../lib/importPlan'
import { commitImport, readSnapshot, recordBackup } from './dataTransfer'
import { db } from './db'
import { addExpense, getMeta, saveBudget, setCurrency } from './repositories'

const TODAY = '2026-12-21'

beforeEach(async () => {
  await db.delete({ disableAutoOpen: false })
  await db.open()
})

const parse = (text: string, name: string): ParsedImport => {
  const r = parseImportText(text, name, TODAY)
  if (!r.ok) throw new Error(r.error)
  return r.data
}
const idOf = async (name: string) => (await db.categories.where('name').equals(name).first())!.id!

async function seedSomeData() {
  await addExpense({ amountMinor: 2000, categoryId: await idOf('Food'), note: 'Tea', date: '2026-12-01' })
  await addExpense({ amountMinor: 4500, categoryId: await idOf('Transport'), note: 'Metro', date: '2026-12-02' })
  await saveBudget('every', '2026-12', 1_000_000)
}

describe('commitImport (merge)', () => {
  it('adds new rows, skips duplicates, creates missing categories', async () => {
    await seedSomeData()
    const parsed = parse('date,amount,category,note\n2026-12-01,20,food,tea\n2026-12-03,99.5,Gym,Monthly\n', 'x.csv')
    const result = await commitImport(parsed, 'merge')

    expect(result).toMatchObject({ added: 1, duplicates: 1, categoriesCreated: 1 })
    expect(await db.expenses.count()).toBe(3)
    const gym = await db.categories.where('name').equals('Gym').first()
    expect(gym).toMatchObject({ isDefault: false, isFallback: false })
    expect(await db.expenses.where('categoryId').equals(gym!.id!).first()).toMatchObject({ amountMinor: 9950, note: 'Monthly' })
  })

  it('importing the same file twice adds nothing the second time', async () => {
    const parsed = parse('date,amount,category\n2026-12-05,10,Food\n2026-12-05,10,Food\n', 'x.csv')
    expect((await commitImport(parsed, 'merge')).added).toBe(2)
    expect((await commitImport(parsed, 'merge')).added).toBe(0)
    expect(await db.expenses.count()).toBe(2)
  })
})

describe('commitImport (replace)', () => {
  it('JSON replace restores a backup exactly: expenses, categories, budgets and currency', async () => {
    await seedSomeData()
    const backup = await readSnapshot()

    // Change everything after the backup was taken.
    await addExpense({ amountMinor: 1, categoryId: await idOf('Food'), note: 'after', date: '2026-12-10' })
    await db.categories.add({ name: 'Temp', icon: 'gift', color: '#111111', isDefault: false, isFallback: false, createdAt: '' })
    await saveBudget('month', '2026-12', 5)
    await setCurrency('USD')

    const json = JSON.stringify(buildJsonExport(backup))
    const result = await commitImport(parse(json, 'b.json'), 'replace')

    expect(result.added).toBe(2)
    expect(result.currencyChangedTo).toBe('INR')
    const after = await readSnapshot()
    expect(after.currency).toBe('INR')
    expect(after.budgets).toEqual([{ month: 'default', limitMinor: 1_000_000 }])
    expect(after.categories.map((c) => c.name).sort()).toEqual(backup.categories.map((c) => c.name).sort())
    expect(after.categories.filter((c) => c.isFallback).map((c) => c.name)).toEqual(['Other'])
    const names = new Map(after.categories.map((c) => [c.id, c.name]))
    expect(after.expenses.map((e) => [e.date, e.amountMinor, names.get(e.categoryId), e.note, e.createdAt])).toEqual(
      backup.expenses.map((e) => [e.date, e.amountMinor, backup.categories.find((c) => c.id === e.categoryId)!.name, e.note, e.createdAt]),
    )
  })

  it('CSV replace swaps expenses but keeps categories and budgets', async () => {
    await seedSomeData()
    const categoriesBefore = await db.categories.count()
    const result = await commitImport(parse('date,amount,category\n2026-12-09,5,Bills\n', 'x.csv'), 'replace')
    expect(result.added).toBe(1)
    expect(await db.expenses.count()).toBe(1)
    expect(await db.categories.count()).toBe(categoriesBefore)
    expect(await db.budgets.count()).toBe(1)
  })

  it('refuses to replace with a file that has no valid rows', async () => {
    await seedSomeData()
    await expect(commitImport(parse('date,amount,category\nbad,0,\n', 'x.csv'), 'replace')).rejects.toThrow(/nothing was replaced/)
    expect(await db.expenses.count()).toBe(2)
  })
})

describe('atomicity', () => {
  it('rolls everything back if a write fails part-way through a replace', async () => {
    await seedSomeData()
    const before = await readSnapshot()

    // Make the 2nd expense insert fail, after expenses were cleared and categories added.
    let inserts = 0
    const failSecondInsert = () => {
      inserts++
      if (inserts === 2) throw new Error('Simulated disk failure')
    }
    db.expenses.hook('creating', failSecondInsert)
    try {
      const parsed = parse('date,amount,category\n2026-12-11,1,Brand new\n2026-12-12,2,Brand new\n', 'x.csv')
      await expect(commitImport(parsed, 'replace')).rejects.toThrow('Simulated disk failure')
    } finally {
      db.expenses.hook('creating').unsubscribe(failSecondInsert)
    }

    const after = await readSnapshot()
    expect(after.expenses).toEqual(before.expenses) // nothing deleted
    expect(after.categories).toEqual(before.categories) // "Brand new" not created
    expect(after.budgets).toEqual(before.budgets)
  })
})

describe('export helpers', () => {
  it('readSnapshot feeds both export formats', async () => {
    await seedSomeData()
    const snap = await readSnapshot()
    expect(buildJsonExport(snap).expenses).toHaveLength(2)
    expect(buildCsvExport(snap.expenses, snap.categories).split('\r\n')[1]).toBe('2026-12-01,20.00,Food,Tea')
  })

  it('recordBackup stores the time of the last export', async () => {
    await recordBackup(new Date('2026-12-21T10:00:00.000Z'))
    expect(await getMeta('lastBackupAt')).toBe('2026-12-21T10:00:00.000Z')
  })
})
