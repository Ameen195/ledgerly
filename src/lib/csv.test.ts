import { describe, expect, it } from 'vitest'
import { CsvParseError, escapeCsvCell, parseCsv, toCsv, unescapeFormulaGuard } from './csv'

describe('escapeCsvCell', () => {
  it('leaves plain values alone', () => {
    expect(escapeCsvCell('Lunch')).toBe('Lunch')
    expect(escapeCsvCell('1250.50')).toBe('1250.50')
  })

  it('quotes commas, quotes, line breaks and edge whitespace', () => {
    expect(escapeCsvCell('Tea, biscuits')).toBe('"Tea, biscuits"')
    expect(escapeCsvCell('The "good" one')).toBe('"The ""good"" one"')
    expect(escapeCsvCell('line1\nline2')).toBe('"line1\nline2"')
    expect(escapeCsvCell(' padded ')).toBe('" padded "')
  })

  it('neutralises spreadsheet formulas', () => {
    expect(escapeCsvCell('=HYPERLINK("http://evil")')).toBe(`"'=HYPERLINK(""http://evil"")"`)
    expect(escapeCsvCell('+1')).toBe("'+1")
    expect(escapeCsvCell('-refund')).toBe("'-refund")
    expect(escapeCsvCell('@SUM(A1)')).toBe("'@SUM(A1)")
  })
})

describe('toCsv', () => {
  it('joins rows with CRLF and ends with a newline', () => {
    expect(toCsv([['a', 'b'], ['1', '2']])).toBe('a,b\r\n1,2\r\n')
  })
})

describe('parseCsv', () => {
  it('parses simple rows', () => {
    expect(parseCsv('a,b\n1,2\n')).toEqual([['a', 'b'], ['1', '2']])
  })

  it('handles CRLF, missing trailing newline and empty cells', () => {
    expect(parseCsv('a,b\r\n1,\r\n,2')).toEqual([['a', 'b'], ['1', ''], ['', '2']])
  })

  it('handles quotes, escaped quotes, commas and newlines inside quotes', () => {
    expect(parseCsv('"Tea, biscuits","He said ""hi""","two\nlines"\n')).toEqual([
      ['Tea, biscuits', 'He said "hi"', 'two\nlines'],
    ])
  })

  it('strips a UTF-8 byte-order mark', () => {
    expect(parseCsv('\uFEFFdate,amount\n')).toEqual([['date', 'amount']])
  })

  it('keeps ₹ and other Unicode intact', () => {
    expect(parseCsv('note\nChai ☕ ₹20\n')).toEqual([['note'], ['Chai ☕ ₹20']])
  })

  it('reports an unterminated quote with its line number', () => {
    expect(() => parseCsv('a,b\n1,"oops\n2,3\n')).toThrow(CsvParseError)
    try {
      parseCsv('a,b\n1,"oops\n2,3\n')
    } catch (e) {
      expect((e as CsvParseError).line).toBe(2)
    }
  })

  it('returns no rows for empty input', () => {
    expect(parseCsv('')).toEqual([])
  })
})

describe('round trip', () => {
  it('parse(toCsv(rows)) gives the rows back, including formula-like text', () => {
    const rows = [
      ['date', 'amount', 'category', 'note'],
      ['2026-12-01', '1250.50', 'Food', 'Tea, "special", biscuits'],
      ['2026-12-02', '20.00', 'Other', '=1+1'],
      ['2026-12-03', '5.00', 'Other', 'multi\nline'],
    ]
    const parsed = parseCsv(toCsv(rows)).map((r) => r.map(unescapeFormulaGuard))
    expect(parsed).toEqual(rows)
  })
})
