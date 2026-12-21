import type { Budget } from '../types/domain'
import { DEFAULT_BUDGET_KEY } from '../types/domain'
import {
  CATEGORY_COLORS,
  FALLBACK_CATEGORY_NAME,
  isCategoryIconKey,
  isHexColor,
  normalizeCategoryName,
  type CategoryIconKey,
} from './categories'
import { CsvParseError, parseCsv, unescapeFormulaGuard } from './csv'
import { isValidIsoDate, isValidMonth, todayIso } from './dates'
import { EXPORT_APP_ID, EXPORT_FORMAT_VERSION } from './exportFormat'
import { isSupportedCurrency, MAX_AMOUNT_MINOR, parseAmountToMinor } from './money'
import { CATEGORY_NAME_MAX_LENGTH, EARLIEST_DATE, NOTE_MAX_LENGTH } from './validation'

/**
 * Import pipeline, step 1 and 2 (pure, no database):
 *   parseImportText  file text  -> validated rows + row-level errors
 *   buildImportPlan  rows + existing data + mode -> exactly what will change
 * Step 3, commitImport (src/db/importTransaction.ts), applies the plan in a
 * single transaction, only after the user has reviewed the preview.
 */

export const MAX_IMPORT_BYTES = 5 * 1024 * 1024
export const MAX_IMPORT_ROWS = 50_000

export interface ImportCandidate {
  /** 1-based row number as the user sees it (CSV: line incl. header; JSON: item number). */
  row: number
  date: string
  amountMinor: number
  categoryName: string
  note: string
  createdAt?: string
  updatedAt?: string
}

export interface ImportIssue {
  row: number
  messages: string[]
}

export interface ImportCategory {
  name: string
  icon: CategoryIconKey
  color: string
  isFallback?: boolean
}

export interface ParsedImport {
  format: 'json' | 'csv'
  /** Currency recorded in a JSON backup (null for CSV). */
  currency: string | null
  categories: ImportCategory[]
  budgets: Budget[]
  candidates: ImportCandidate[]
  invalid: ImportIssue[]
  totalRows: number
  /** File-level notes that are not row errors (e.g. "2 budgets were skipped"). */
  warnings: string[]
}

export type ParseResult = { ok: true; data: ParsedImport } | { ok: false; error: string }

/* ------------------------------ Row checks ------------------------------- */

interface RawRow {
  date: unknown
  amount: unknown
  category: unknown
  note: unknown
  createdAt?: unknown
  updatedAt?: unknown
}

function validateRow(raw: RawRow, row: number, amountKind: 'minor' | 'text', today: string): ImportCandidate | ImportIssue {
  const messages: string[] = []

  const date = typeof raw.date === 'string' ? raw.date.trim() : ''
  if (!date) messages.push('Date is missing.')
  else if (!isValidIsoDate(date)) messages.push(`“${date}” is not a valid date. Use YYYY-MM-DD, e.g. 2026-12-21.`)
  else if (date > today) messages.push(`${date} is in the future.`)
  else if (date < EARLIEST_DATE) messages.push(`${date} is before ${EARLIEST_DATE}.`)

  let amountMinor = 0
  if (amountKind === 'minor') {
    if (typeof raw.amount !== 'number' || !Number.isSafeInteger(raw.amount)) messages.push('Amount must be a whole number of minor units (e.g. paise).')
    else if (raw.amount <= 0) messages.push('Amount must be more than zero.')
    else if (raw.amount > MAX_AMOUNT_MINOR) messages.push('Amount is too large.')
    else amountMinor = raw.amount
  } else {
    const rawText = typeof raw.amount === 'string' ? raw.amount.trim() : ''
    // Tolerate one leading currency symbol or 3-letter code a spreadsheet user may have typed ("₹1,250.50", "INR 20").
    const stripped = rawText.replace(/^(?:[A-Z]{3}\s?|[^\w\s.,-]+\s?)/i, '')
    const parsed = parseAmountToMinor(stripped || rawText)
    if (!rawText) messages.push('Amount is missing.')
    else if (!parsed.ok) messages.push(`Amount “${rawText}”: ${parsed.error}`)
    else if (parsed.value <= 0) messages.push('Amount must be more than zero.')
    else amountMinor = parsed.value
  }

  const categoryName = typeof raw.category === 'string' ? raw.category.trim().replace(/\s+/g, ' ') : ''
  if (!categoryName) messages.push('Category is missing.')
  else if (categoryName.length > CATEGORY_NAME_MAX_LENGTH)
    messages.push(`Category name is longer than ${CATEGORY_NAME_MAX_LENGTH} characters.`)

  const note = typeof raw.note === 'string' ? raw.note.trim() : raw.note == null ? '' : null
  if (note === null) messages.push('Note must be text.')
  else if (note.length > NOTE_MAX_LENGTH) messages.push(`Note is longer than ${NOTE_MAX_LENGTH} characters.`)

  if (messages.length > 0) return { row, messages }

  const isIso = (v: unknown): v is string => typeof v === 'string' && !Number.isNaN(Date.parse(v))
  return {
    row,
    date,
    amountMinor,
    categoryName,
    note: note ?? '',
    ...(isIso(raw.createdAt) ? { createdAt: raw.createdAt } : {}),
    ...(isIso(raw.updatedAt) ? { updatedAt: raw.updatedAt } : {}),
  }
}

const isIssue = (x: ImportCandidate | ImportIssue): x is ImportIssue => 'messages' in x

/* -------------------------------- Parsing -------------------------------- */

export function detectFormat(text: string, fileName: string): 'json' | 'csv' {
  const lower = fileName.toLowerCase()
  if (lower.endsWith('.json')) return 'json'
  if (lower.endsWith('.csv')) return 'csv'
  return /^\s*[[{]/.test(text) ? 'json' : 'csv'
}

export function parseImportText(text: string, fileName: string, today: string = todayIso()): ParseResult {
  if (text.trim() === '') return { ok: false, error: 'The file is empty.' }
  return detectFormat(text, fileName) === 'json' ? parseJson(text, today) : parseCsvImport(text, today)
}

function parseJson(text: string, today: string): ParseResult {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return { ok: false, error: 'This file is not valid JSON. It may be damaged or not a Ledgerly backup.' }
  }

  const file = data as Record<string, unknown> | null
  if (!file || typeof file !== 'object' || Array.isArray(file) || file.app !== EXPORT_APP_ID) {
    return { ok: false, error: 'This JSON file is not a Ledgerly backup.' }
  }
  if (typeof file.formatVersion !== 'number') return { ok: false, error: 'The backup has no format version.' }
  if (file.formatVersion > EXPORT_FORMAT_VERSION) {
    return { ok: false, error: `This backup was made by a newer version of Ledgerly (format ${file.formatVersion}). Update the app, then try again.` }
  }
  if (file.formatVersion !== EXPORT_FORMAT_VERSION) {
    return { ok: false, error: `Backup format ${file.formatVersion} is not supported.` }
  }
  if (!Array.isArray(file.expenses)) return { ok: false, error: 'The backup has no expenses list.' }
  if (file.expenses.length > MAX_IMPORT_ROWS) {
    return { ok: false, error: `The backup has ${file.expenses.length.toLocaleString('en-IN')} expenses; the limit is ${MAX_IMPORT_ROWS.toLocaleString('en-IN')}.` }
  }

  const warnings: string[] = []

  // Categories: keep valid ones, repair cosmetic fields, first name wins.
  const categories: ImportCategory[] = []
  const seen = new Set<string>()
  let skippedCategories = 0
  for (const [i, c] of (Array.isArray(file.categories) ? file.categories : []).entries()) {
    const item = c as Record<string, unknown> | null
    const name = typeof item?.name === 'string' ? item.name.trim().replace(/\s+/g, ' ') : ''
    const key = normalizeCategoryName(name)
    if (!name || name.length > CATEGORY_NAME_MAX_LENGTH || seen.has(key)) {
      skippedCategories++
      continue
    }
    seen.add(key)
    categories.push({
      name,
      icon: isCategoryIconKey(item?.icon) ? item.icon : 'circle-ellipsis',
      color: isHexColor(item?.color) ? (item.color as string).toUpperCase() : (CATEGORY_COLORS[i % CATEGORY_COLORS.length] as string),
    })
  }
  if (skippedCategories > 0) warnings.push(`${skippedCategories} category entries were invalid or repeated and were skipped.`)

  // Budgets: keep valid ones only.
  const budgets: Budget[] = []
  let skippedBudgets = 0
  for (const b of Array.isArray(file.budgets) ? file.budgets : []) {
    const item = b as Record<string, unknown> | null
    const month = item?.month
    const limit = item?.limitMinor
    if (
      (month === DEFAULT_BUDGET_KEY || isValidMonth(month)) &&
      typeof limit === 'number' &&
      Number.isSafeInteger(limit) &&
      limit > 0 &&
      limit <= MAX_AMOUNT_MINOR &&
      !budgets.some((x) => x.month === month)
    ) {
      budgets.push({ month: month as string, limitMinor: limit })
    } else {
      skippedBudgets++
    }
  }
  if (skippedBudgets > 0) warnings.push(`${skippedBudgets} budget entries were invalid and will be skipped.`)

  let currency: string | null = null
  if (typeof file.currency === 'string' && isSupportedCurrency(file.currency)) currency = file.currency
  else warnings.push('The backup’s currency is missing or not supported; amounts will use your current currency.')

  const candidates: ImportCandidate[] = []
  const invalid: ImportIssue[] = []
  file.expenses.forEach((e, index) => {
    const item = (e ?? {}) as Record<string, unknown>
    const result = validateRow(
      { date: item.date, amount: item.amountMinor, category: item.category, note: item.note, createdAt: item.createdAt, updatedAt: item.updatedAt },
      index + 1,
      'minor',
      today,
    )
    if (isIssue(result)) invalid.push(result)
    else candidates.push(result)
  })

  return { ok: true, data: { format: 'json', currency, categories, budgets, candidates, invalid, totalRows: file.expenses.length, warnings } }
}

function parseCsvImport(text: string, today: string): ParseResult {
  let rows: string[][]
  try {
    rows = parseCsv(text)
  } catch (e) {
    return { ok: false, error: e instanceof CsvParseError ? `The CSV file is malformed: ${e.message}` : 'The CSV file could not be read.' }
  }

  const header = rows[0]?.map((h) => h.trim().toLowerCase())
  if (!header) return { ok: false, error: 'The file is empty.' }
  const col = (name: string) => header.indexOf(name)
  const missing = ['date', 'amount', 'category'].filter((h) => col(h) === -1)
  if (missing.length > 0) {
    return {
      ok: false,
      error: `The CSV header must include date, amount and category (note is optional). Missing: ${missing.join(', ')}.`,
    }
  }

  const body = rows.slice(1)
  if (body.length > MAX_IMPORT_ROWS) {
    return { ok: false, error: `The file has ${body.length.toLocaleString('en-IN')} rows; the limit is ${MAX_IMPORT_ROWS.toLocaleString('en-IN')}.` }
  }

  const candidates: ImportCandidate[] = []
  const invalid: ImportIssue[] = []
  let totalRows = 0
  body.forEach((cells, index) => {
    if (cells.every((c) => c.trim() === '')) return // ignore blank lines
    totalRows++
    const get = (name: string) => {
      const i = col(name)
      return i === -1 ? '' : unescapeFormulaGuard(cells[i] ?? '')
    }
    // Row number as seen in a spreadsheet: header is row 1.
    const result = validateRow({ date: get('date'), amount: get('amount'), category: get('category'), note: get('note') }, index + 2, 'text', today)
    if (isIssue(result)) invalid.push(result)
    else candidates.push(result)
  })

  if (totalRows === 0) return { ok: false, error: 'The CSV file has a header but no expense rows.' }
  return { ok: true, data: { format: 'csv', currency: null, categories: [], budgets: [], candidates, invalid, totalRows, warnings: [] } }
}

/* -------------------------------- Planning ------------------------------- */

export type ImportMode = 'merge' | 'replace'

export interface ExistingData {
  expenses: ReadonlyArray<{ date: string; amountMinor: number; categoryId: number; note: string }>
  categories: ReadonlyArray<{ id?: number; name: string }>
  budgets: readonly Budget[]
  currency: string
}

export interface ImportPlan {
  mode: ImportMode
  format: 'json' | 'csv'
  totalRows: number
  toAdd: ImportCandidate[]
  /** Rows skipped because the same expense already exists (merge only). */
  duplicates: ImportCandidate[]
  invalid: ImportIssue[]
  /** Categories that will be created. */
  newCategories: ImportCategory[]
  /** Replace + JSON backup: categories, budgets and currency are restored from the file too
   *  (Replace + CSV only replaces expenses; categories and budgets stay). */
  fullRestore: boolean
  /** Budgets that will be written. */
  budgets: Budget[]
  /** Replace + JSON with a different currency: the app switches to the backup's currency. */
  currencyChange: { from: string; to: string } | null
  /** Merge with a different currency: amounts are NOT converted; warn. */
  currencyMismatch: { file: string; current: string } | null
  warnings: string[]
}

/** Same day, amount, category and note: treated as the same expense. */
export function expenseFingerprint(date: string, amountMinor: number, categoryName: string, note: string): string {
  return `${date}|${amountMinor}|${normalizeCategoryName(categoryName)}|${note.trim().toLocaleLowerCase()}`
}

export function buildImportPlan(parsed: ParsedImport, existing: ExistingData, mode: ImportMode): ImportPlan {
  const fullRestore = mode === 'replace' && parsed.format === 'json'

  // Categories that will exist before expenses are added.
  const available = new Map<string, ImportCategory | { name: string }>()
  if (!fullRestore) for (const c of existing.categories) available.set(normalizeCategoryName(c.name), c)

  const newCategories: ImportCategory[] = []
  const addCategory = (c: ImportCategory) => {
    const key = normalizeCategoryName(c.name)
    if (available.has(key)) return
    available.set(key, c)
    newCategories.push(c)
  }

  if (fullRestore) {
    for (const c of parsed.categories) addCategory({ ...c, isFallback: normalizeCategoryName(c.name) === normalizeCategoryName(FALLBACK_CATEGORY_NAME) })
  }

  // Duplicate detection (merge only) as a multiset: if the file has two identical
  // ₹20 teas on one day and the app already has one, exactly one is new.
  const existingCounts = new Map<string, number>()
  if (mode === 'merge') {
    const namesById = new Map(existing.categories.map((c) => [c.id, c.name]))
    for (const e of existing.expenses) {
      const fp = expenseFingerprint(e.date, e.amountMinor, namesById.get(e.categoryId) ?? '', e.note)
      existingCounts.set(fp, (existingCounts.get(fp) ?? 0) + 1)
    }
  }

  const fileStyles = new Map(parsed.categories.map((c) => [normalizeCategoryName(c.name), c]))
  let colorIndex = existing.categories.length
  const toAdd: ImportCandidate[] = []
  const duplicates: ImportCandidate[] = []

  for (const candidate of parsed.candidates) {
    const fp = expenseFingerprint(candidate.date, candidate.amountMinor, candidate.categoryName, candidate.note)
    const remaining = existingCounts.get(fp) ?? 0
    if (remaining > 0) {
      existingCounts.set(fp, remaining - 1)
      duplicates.push(candidate)
      continue
    }
    toAdd.push(candidate)
    // Category mapping by name; unknown names become new categories.
    const key = normalizeCategoryName(candidate.categoryName)
    if (!available.has(key)) {
      addCategory(
        fileStyles.get(key) ?? {
          name: candidate.categoryName,
          icon: 'circle-ellipsis',
          color: CATEGORY_COLORS[colorIndex++ % CATEGORY_COLORS.length] as string,
        },
      )
    }
  }

  // Replacing categories must still leave an "Other" fallback category.
  if (fullRestore && !available.has(normalizeCategoryName(FALLBACK_CATEGORY_NAME))) {
    addCategory({ name: FALLBACK_CATEGORY_NAME, icon: 'circle-ellipsis', color: '#8A94A3', isFallback: true })
  }

  // Budgets: replace writes all of the backup's; merge only fills months you haven't set.
  const existingBudgetKeys = new Set(existing.budgets.map((b) => b.month))
  const budgets = mode === 'replace' ? parsed.budgets : parsed.budgets.filter((b) => !existingBudgetKeys.has(b.month))

  const differentCurrency = parsed.currency !== null && parsed.currency !== existing.currency
  return {
    mode,
    format: parsed.format,
    totalRows: parsed.totalRows,
    toAdd,
    duplicates,
    invalid: parsed.invalid,
    newCategories,
    fullRestore,
    budgets,
    currencyChange: mode === 'replace' && differentCurrency ? { from: existing.currency, to: parsed.currency as string } : null,
    currencyMismatch: mode === 'merge' && differentCurrency ? { file: parsed.currency as string, current: existing.currency } : null,
    warnings: parsed.warnings,
  }
}
