import Dexie, { type EntityTable, type Transaction } from 'dexie'
import { DEFAULT_CATEGORIES } from '../lib/categories'
import { DEFAULT_CURRENCY } from '../lib/money'
import type { Budget, Category, Expense, MetaRecord } from '../types/domain'

export const DB_NAME = 'ledgerly'

/**
 * The IndexedDB database, via Dexie.
 *
 * Schema strings list the primary key first, then indexed fields only
 * (fields you query or sort by). Other fields are stored but not indexed.
 *   ++id      auto-incrementing primary key
 *   &name     unique index
 *   [a+b]     compound index (e.g. "expenses in this month for this category")
 *
 * MIGRATION STRATEGY
 *   - Never edit a version that has shipped. Users' browsers hold data in it.
 *   - To change the schema, add a new version below the last one:
 *       this.version(2)
 *         .stores({ expenses: '++id, date, categoryId, createdAt, [date+categoryId], newField' })
 *         .upgrade(async (tx) => {
 *           await tx.table('expenses').toCollection().modify((e) => { e.newField = 'x' })
 *         })
 *   - Only list tables whose indexes change; Dexie carries the rest forward.
 *   - Cover each upgrade with a test in db.test.ts (fake-indexeddb).
 */
export class LedgerDatabase extends Dexie {
  expenses!: EntityTable<Expense, 'id'>
  categories!: EntityTable<Category, 'id'>
  budgets!: EntityTable<Budget, 'month'>
  meta!: EntityTable<MetaRecord, 'key'>

  constructor(name: string = DB_NAME) {
    super(name)

    this.version(1).stores({
      expenses: '++id, date, categoryId, createdAt, [date+categoryId]',
      categories: '++id, &name',
      budgets: '&month',
      meta: '&key',
    })

    // Runs exactly once, when the database is first created, inside the
    // same transaction that creates the tables. So seeding is all-or-nothing
    // and can never produce duplicate default categories.
    this.on('populate', (tx) => seedDatabase(tx))
  }
}

async function seedDatabase(tx: Transaction): Promise<void> {
  const createdAt = new Date().toISOString()
  await tx.table<Category, number>('categories').bulkAdd(
    DEFAULT_CATEGORIES.map((c) => ({ ...c, isDefault: true, createdAt })),
  )
  await tx.table<MetaRecord, string>('meta').add({ key: 'currency', value: DEFAULT_CURRENCY })
}

/** The app-wide database instance. */
export const db = new LedgerDatabase()
