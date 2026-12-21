import type { ReactNode } from 'react'

interface ChartDataTableProps {
  caption: string
  columns: [string, string, ...string[]]
  rows: ReactNode[][]
}

/**
 * Every chart has its data available as a real table, for screen-reader and
 * keyboard users (and anyone who prefers exact numbers). Collapsed by default.
 */
export function ChartDataTable({ caption, columns, rows }: ChartDataTableProps) {
  return (
    <details className="group mt-3 text-sm">
      <summary className="inline-flex cursor-pointer items-center gap-1 rounded-control py-1 pointer-coarse:min-h-11 text-xs font-medium text-muted hover:text-ink">
        View as table
      </summary>
      <div className="mt-2 max-h-72 overflow-auto rounded-control border border-line">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead className="sticky top-0 bg-elevated text-xs text-muted">
            <tr>
              {columns.map((c, i) => (
                <th key={c} scope="col" className={i === 0 ? 'px-3 py-2 font-medium' : 'px-3 py-2 text-right font-medium'}>
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((row, r) => (
              <tr key={r}>
                {row.map((cell, i) =>
                  i === 0 ? (
                    <th key={i} scope="row" className="px-3 py-2 font-normal text-ink">
                      {cell}
                    </th>
                  ) : (
                    <td key={i} className="tabular px-3 py-2 text-right text-ink">
                      {cell}
                    </td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}
