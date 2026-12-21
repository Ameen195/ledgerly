/**
 * Minimal, dependency-free CSV (RFC 4180) writer and parser.
 *
 * Writer: quotes fields containing commas, quotes or line breaks, and guards
 * against "CSV injection": a note like `=HYPERLINK(...)` would run as a
 * formula when the file is opened in Excel or Sheets, so cells starting with
 * = + - @ (or a tab / carriage return) get a leading apostrophe.
 *
 * Parser: handles quoted fields, escaped quotes (""), commas and line breaks
 * inside quotes, CRLF or LF line endings, and a UTF-8 byte-order mark.
 */

const FORMULA_TRIGGERS = new Set(['=', '+', '-', '@', '\t', '\r'])

export function escapeCsvCell(value: string): string {
  let cell = value
  if (cell.length > 0 && FORMULA_TRIGGERS.has(cell[0] as string)) cell = `'${cell}`
  if (/[",\r\n]/.test(cell) || cell !== cell.trim()) cell = `"${cell.replace(/"/g, '""')}"`
  return cell
}

/** Rows to CSV text with CRLF line endings (what spreadsheets expect). */
export function toCsv(rows: ReadonlyArray<ReadonlyArray<string>>): string {
  return rows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n') + '\r\n'
}

/** Reverse the formula guard added by escapeCsvCell, so exports round-trip. */
export function unescapeFormulaGuard(cell: string): string {
  return cell.length > 1 && cell[0] === "'" && FORMULA_TRIGGERS.has(cell[1] as string) ? cell.slice(1) : cell
}

export class CsvParseError extends Error {
  readonly line: number
  constructor(message: string, line: number) {
    super(message)
    this.name = 'CsvParseError'
    this.line = line
  }
}

/** Parse CSV text into rows of cells. Throws CsvParseError on an unterminated quote. */
export function parseCsv(text: string): string[][] {
  const input = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let inQuotes = false
  let line = 1
  let quoteStartLine = 1

  for (let i = 0; i < input.length; i++) {
    const ch = input[i]

    if (inQuotes) {
      if (ch === '"') {
        if (input[i + 1] === '"') {
          cell += '"'
          i++
        } else {
          inQuotes = false
        }
      } else {
        if (ch === '\n') line++
        cell += ch
      }
      continue
    }

    if (ch === '"' && cell === '') {
      inQuotes = true
      quoteStartLine = line
    } else if (ch === ',') {
      row.push(cell)
      cell = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && input[i + 1] === '\n') i++
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
      line++
    } else {
      cell += ch
    }
  }

  if (inQuotes) throw new CsvParseError(`A quoted value that starts on line ${quoteStartLine} is never closed.`, quoteStartLine)

  // Last line without a trailing newline.
  if (cell !== '' || row.length > 0) {
    row.push(cell)
    rows.push(row)
  }
  return rows
}
