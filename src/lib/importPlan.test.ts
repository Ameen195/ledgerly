import { describe, expect, it } from 'vitest'
import type { Category, Expense } from '../types/domain'
import { buildCsvExport, buildJsonExport, exportFileName } from './exportFormat'
import { buildImportPlan, detectFormat, parseImportText, type ExistingData, type ParsedImport } from './importPlan'

const TODAY = '2026-12-21'

const categories: (Category & { id: number })[] = [
  { id: 1, name: 'Food', icon: 'utensils', color: '#E07A5F', isDefault: true, isFallback: false, createdAt: '' },
  { id: 2, name: 'Transport', icon: 'car', color: '#5B8DEF', isDefault: true, isFallback: false, createdAt: '' },
  { id: 8, name: 'Other', icon: 'circle-ellipsis', color: '#8A94A3', isDefault: true, isFallback: true, createdAt: '' },
]
const expense = (date: string, amountMinor: number, categoryId: number, note = ''): Expense => ({
  date,
  amountMinor,
  categoryId,
  note,
  createdAt: `${date}T09:00:00.000Z`,
  updatedAt: `${date}T09:00:00.000Z`,
})
const existing = (overrides: Partial<ExistingData> = {}): ExistingData => ({
  expenses: [],
  categories,
  budgets: [],
  currency: 'INR',
  ...overrides,
})
const parseOk = (text: string, name: string): ParsedImport => {
  const result = parseImportText(text, name, TODAY)
  if (!result.ok) throw new Error(`expected ok, got: ${result.error}`)
  return result.data
}

/* ------------------------------------------------------------------ CSV -- */

describe('CSV import parsing', () => {
  it('accepts a valid file with any column order and an optional note column', () => {
    const data = parseOk('Category,Date,Amount\nFood,2026-12-01,250\n', 'x.csv')
    expect(data.candidates).toEqual([{ row: 2, date: '2026-12-01', amountMinor: 25000, categoryName: 'Food', note: '' }])
  })

  it('tolerates currency symbols and grouping in amounts', () => {
    const data = parseOk('date,amount,category,note\n2026-12-01,"₹1,250.50",Food,Tea\n2026-12-02,INR 20,Food,\n', 'x.csv')
    expect(data.candidates.map((c) => c.amountMinor)).toEqual([125050, 2000])
  })

  it('reports row-level errors with spreadsheet row numbers and keeps valid rows', () => {
    const csv = [
      'date,amount,category,note',
      '2026-12-01,100,Food,ok',
      '01/12/2026,100,Food,bad date',
      '2026-12-02,abc,Food,bad amount',
      '2026-12-03,0,Food,zero',
      '2026-12-04,10,,no category',
      '2026-12-30,10,Food,future',
      `2026-12-05,10,Food,${'x'.repeat(121)}`,
    ].join('\n')
    const data = parseOk(csv, 'x.csv')
    expect(data.totalRows).toBe(7)
    expect(data.candidates.map((c) => c.row)).toEqual([2])
    expect(data.invalid.map((i) => i.row)).toEqual([3, 4, 5, 6, 7, 8])
    expect(data.invalid[0]?.messages[0]).toMatch(/Use YYYY-MM-DD/)
    expect(data.invalid[2]?.messages).toEqual(['Amount must be more than zero.'])
    expect(data.invalid[4]?.messages[0]).toMatch(/in the future/)
  })

  it('quotes the original value when an amount is not a number', () => {
    const data = parseOk('date,amount,category\n2026-12-01,x,Food\n2026-12-01,abc,Food\n2026-12-01,,Food\n', 'x.csv')
    expect(data.invalid.map((i) => i.messages[0])).toEqual([
      'Amount “x”: Enter a valid number, like 1250.50.',
      'Amount “abc”: Enter a valid number, like 1250.50.',
      'Amount is missing.',
    ])
  })

  it('collects every problem on a row, not just the first', () => {
    const data = parseOk('date,amount,category\nnope,,\n', 'x.csv')
    expect(data.invalid[0]?.messages).toHaveLength(3)
  })

  it('skips blank lines', () => {
    expect(parseOk('date,amount,category\n\n2026-12-01,5,Food\n,,\n', 'x.csv').totalRows).toBe(1)
  })

  it('rejects files without the required header', () => {
    expect(parseImportText('when,how much\n2026-12-01,5\n', 'x.csv', TODAY)).toEqual({
      ok: false,
      error: expect.stringContaining('Missing: date, amount, category'),
    })
  })

  it('rejects malformed CSV and empty files with a clear message', () => {
    expect(parseImportText('date,amount,category\n"2026-12-01,5,Food\n', 'x.csv', TODAY)).toMatchObject({ ok: false, error: expect.stringContaining('malformed') })
    expect(parseImportText('   ', 'x.csv', TODAY)).toEqual({ ok: false, error: 'The file is empty.' })
    expect(parseImportText('date,amount,category\n', 'x.csv', TODAY)).toMatchObject({ ok: false, error: expect.stringContaining('no expense rows') })
  })
})

/* ----------------------------------------------------------------- JSON -- */

describe('JSON import parsing', () => {
  const backup = (overrides: Record<string, unknown> = {}) =>
    JSON.stringify({
      app: 'ledgerly',
      formatVersion: 1,
      exportedAt: '2026-12-21T00:00:00.000Z',
      currency: 'INR',
      categories: [{ name: 'Pets', icon: 'paw-print', color: '#6baf5b' }],
      budgets: [{ month: 'default', limitMinor: 5_000_000 }],
      expenses: [{ date: '2026-12-01', amountMinor: 999, category: 'Pets', note: 'Treats', createdAt: '2026-12-01T10:00:00.000Z' }],
      ...overrides,
    })

  it('parses a valid backup', () => {
    const data = parseOk(backup(), 'b.json')
    expect(data.currency).toBe('INR')
    expect(data.categories).toEqual([{ name: 'Pets', icon: 'paw-print', color: '#6BAF5B' }])
    expect(data.budgets).toEqual([{ month: 'default', limitMinor: 5_000_000 }])
    expect(data.candidates[0]).toMatchObject({ row: 1, amountMinor: 999, categoryName: 'Pets', createdAt: '2026-12-01T10:00:00.000Z' })
  })

  it('rejects non-JSON, other apps and newer formats', () => {
    expect(parseImportText('{oops', 'b.json', TODAY)).toMatchObject({ ok: false, error: expect.stringContaining('not valid JSON') })
    expect(parseImportText('{"app":"other"}', 'b.json', TODAY)).toMatchObject({ ok: false, error: expect.stringContaining('not a Ledgerly backup') })
    expect(parseImportText(backup({ formatVersion: 2 }), 'b.json', TODAY)).toMatchObject({ ok: false, error: expect.stringContaining('newer version') })
  })

  it('requires integer minor-unit amounts in JSON', () => {
    const data = parseOk(backup({ expenses: [{ date: '2026-12-01', amountMinor: 12.5, category: 'Food' }] }), 'b.json')
    expect(data.invalid[0]?.messages[0]).toMatch(/whole number/)
  })

  it('repairs cosmetic category fields and skips bad budgets with a warning', () => {
    const data = parseOk(
      backup({
        categories: [{ name: 'Pets', icon: 'rocket', color: 'blue' }, { name: 'pets' }, { name: '' }],
        budgets: [{ month: '2026-13', limitMinor: 1 }, { month: '2026-12', limitMinor: -5 }],
        currency: 'XYZ',
      }),
      'b.json',
    )
    expect(data.categories).toHaveLength(1)
    expect(data.categories[0]?.icon).toBe('circle-ellipsis')
    expect(data.budgets).toEqual([])
    expect(data.currency).toBeNull()
    expect(data.warnings).toHaveLength(3)
  })
})

describe('detectFormat', () => {
  it('uses the extension, then sniffs the content', () => {
    expect(detectFormat('{}', 'a.csv')).toBe('csv')
    expect(detectFormat('  {"app":1}', 'download')).toBe('json')
    expect(detectFormat('date,amount', 'download')).toBe('csv')
  })
})

/* ------------------------------------------------------------- Planning -- */

describe('buildImportPlan (merge)', () => {
  it('maps categories by name, case-insensitively, and creates unknown ones', () => {
    const parsed = parseOk('date,amount,category\n2026-12-01,5,food\n2026-12-01,7,Gym\n', 'x.csv')
    const plan = buildImportPlan(parsed, existing(), 'merge')
    expect(plan.toAdd).toHaveLength(2)
    expect(plan.newCategories.map((c) => c.name)).toEqual(['Gym'])
  })

  it('skips rows that already exist, counting identical rows as a multiset', () => {
    const parsed = parseOk('date,amount,category,note\n2026-12-01,20,Food,Tea\n2026-12-01,20,Food,tea\n2026-12-02,20,Food,Tea\n', 'x.csv')
    const plan = buildImportPlan(parsed, existing({ expenses: [expense('2026-12-01', 2000, 1, 'Tea')] }), 'merge')
    expect(plan.duplicates.map((d) => d.row)).toEqual([2])
    expect(plan.toAdd.map((d) => d.row)).toEqual([3, 4])
  })

  it('re-importing your own export adds nothing', () => {
    const own = [expense('2026-12-01', 2000, 1, 'Tea'), expense('2026-12-02', 4500, 2, 'Metro')]
    const json = JSON.stringify(buildJsonExport({ expenses: own, categories, budgets: [], currency: 'INR' }))
    const plan = buildImportPlan(parseOk(json, 'b.json'), existing({ expenses: own }), 'merge')
    expect(plan.toAdd).toHaveLength(0)
    expect(plan.duplicates).toHaveLength(2)
    expect(plan.newCategories).toHaveLength(0)
  })

  it('only fills budgets you have not set, and warns about a different currency', () => {
    const json = JSON.stringify(
      buildJsonExport({
        expenses: [],
        categories,
        budgets: [
          { month: 'default', limitMinor: 1 },
          { month: '2026-11', limitMinor: 2 },
        ],
        currency: 'USD',
      }),
    )
    const plan = buildImportPlan(parseOk(json, 'b.json'), existing({ budgets: [{ month: 'default', limitMinor: 9 }] }), 'merge')
    expect(plan.budgets).toEqual([{ month: '2026-11', limitMinor: 2 }])
    expect(plan.currencyMismatch).toEqual({ file: 'USD', current: 'INR' })
    expect(plan.currencyChange).toBeNull()
  })
})

describe('buildImportPlan (replace)', () => {
  it('JSON replace restores the backup’s categories and switches currency', () => {
    const json = JSON.stringify(
      buildJsonExport({
        expenses: [expense('2026-12-01', 100, 9)],
        categories: [{ ...categories[0]!, id: 9, name: 'Groceries' }],
        budgets: [{ month: 'default', limitMinor: 5 }],
        currency: 'USD',
      }),
    )
    const plan = buildImportPlan(parseOk(json, 'b.json'), existing({ expenses: [expense('2026-12-01', 100, 1)] }), 'replace')
    expect(plan.fullRestore).toBe(true)
    expect(plan.duplicates).toHaveLength(0) // nothing is compared when replacing
    expect(plan.newCategories.map((c) => [c.name, c.isFallback])).toEqual([
      ['Groceries', false],
      ['Other', true], // a fallback category is always kept
    ])
    expect(plan.budgets).toHaveLength(1)
    expect(plan.currencyChange).toEqual({ from: 'INR', to: 'USD' })
  })

  it('CSV replace keeps existing categories', () => {
    const plan = buildImportPlan(parseOk('date,amount,category\n2026-12-01,5,Food\n', 'x.csv'), existing(), 'replace')
    expect(plan.fullRestore).toBe(false)
    expect(plan.newCategories).toEqual([])
  })
})

/* --------------------------------------------------------------- Export -- */

describe('exports', () => {
  const data = [expense('2026-12-02', 4500, 2, 'Metro, card'), expense('2026-12-01', 125050, 1, '=cmd')]

  it('JSON export references categories by name and sorts oldest first', () => {
    const file = buildJsonExport({ expenses: data, categories, budgets: [], currency: 'INR', now: new Date('2026-12-21T10:00:00Z') })
    expect(file).toMatchObject({ app: 'ledgerly', formatVersion: 1, exportedAt: '2026-12-21T10:00:00.000Z', currency: 'INR' })
    expect(file.expenses.map((e) => [e.date, e.category])).toEqual([
      ['2026-12-01', 'Food'],
      ['2026-12-02', 'Transport'],
    ])
  })

  it('CSV export uses plain decimals, escapes text and guards formulas', () => {
    expect(buildCsvExport(data, categories)).toBe(
      'date,amount,category,note\r\n2026-12-01,1250.50,Food,\'=cmd\r\n2026-12-02,45.00,Transport,"Metro, card"\r\n',
    )
  })

  it('CSV export round-trips through the importer', () => {
    const parsed = parseOk(buildCsvExport(data, categories), 'x.csv')
    expect(parsed.invalid).toEqual([])
    expect(parsed.candidates.map((c) => [c.date, c.amountMinor, c.categoryName, c.note])).toEqual([
      ['2026-12-01', 125050, 'Food', '=cmd'],
      ['2026-12-02', 4500, 'Transport', 'Metro, card'],
    ])
  })

  it('names files by date', () => {
    expect(exportFileName('json', new Date(2026, 11, 21))).toBe('ledgerly-backup-2026-12-21.json')
    expect(exportFileName('csv', new Date(2026, 11, 21))).toBe('ledgerly-expenses-2026-12-21.csv')
  })
})
