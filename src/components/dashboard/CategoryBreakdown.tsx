import type { StoredCategory } from '../../hooks/useData'
import { formatMinor } from '../../lib/money'
import type { CategoryTotal } from '../../lib/summary'
import { ChartDataTable } from '../charts/ChartDataTable'
import { CategoryDonut } from '../charts/LazyCharts'
import { CategoryIcon } from '../expenses/CategoryIcon'

interface CategoryBreakdownProps {
  totals: CategoryTotal[]
  categoriesById: Map<number, StoredCategory>
  totalMinor: number
  currency: string
  /** Show at most this many rows in the legend (the rest are summed into "More"). */
  limit?: number
  donutSize?: number
  layout?: 'stacked' | 'side-by-side'
}

/** Donut + legend list with share bars. The list itself is readable text, not just colour. */
export function CategoryBreakdown({
  totals,
  categoriesById,
  totalMinor,
  currency,
  limit,
  donutSize = 180,
  layout = 'stacked',
}: CategoryBreakdownProps) {
  const slices = totals.map((t) => {
    const category = categoriesById.get(t.categoryId)
    return {
      categoryId: t.categoryId,
      name: category?.name ?? 'Unknown',
      color: category?.color ?? '#8A94A3',
      icon: category?.icon ?? ('circle-ellipsis' as const),
      totalMinor: t.totalMinor,
      share: t.share,
      count: t.count,
    }
  })

  const shown = limit ? slices.slice(0, limit) : slices
  const hidden = limit ? slices.slice(limit) : []
  const hiddenTotal = hidden.reduce((s, x) => s + x.totalMinor, 0)

  return (
    <div className={layout === 'side-by-side' ? 'grid items-center gap-6 md:grid-cols-[auto_1fr]' : ''}>
      <CategoryDonut slices={slices} totalMinor={totalMinor} currency={currency} size={donutSize} />

      <div className={layout === 'side-by-side' ? '' : 'mt-5'}>
        <ul className="space-y-3">
          {shown.map((s) => (
            <li key={s.categoryId} className="flex items-center gap-3">
              <CategoryIcon icon={s.icon} color={s.color} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="truncate font-medium text-ink">{s.name}</span>
                  <span className="tabular shrink-0 font-semibold text-ink">{formatMinor(s.totalMinor, currency)}</span>
                </div>
                <div className="mt-1.5 flex items-center gap-2">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-elevated">
                    <div className="h-full rounded-full" style={{ width: `${Math.max(s.share * 100, 1)}%`, backgroundColor: s.color }} />
                  </div>
                  <span className="tabular w-9 shrink-0 text-right text-xs text-muted">{Math.round(s.share * 100)}%</span>
                </div>
              </div>
            </li>
          ))}
        </ul>
        {hidden.length > 0 ? (
          <p className="mt-3 text-xs text-muted">
            + {hidden.length} more {hidden.length === 1 ? 'category' : 'categories'} · {formatMinor(hiddenTotal, currency)}
          </p>
        ) : null}
        <ChartDataTable
          caption="Spending by category"
          columns={['Category', 'Amount', 'Share', 'Transactions']}
          rows={slices.map((s) => [s.name, formatMinor(s.totalMinor, currency), `${Math.round(s.share * 100)}%`, s.count])}
        />
      </div>
    </div>
  )
}
