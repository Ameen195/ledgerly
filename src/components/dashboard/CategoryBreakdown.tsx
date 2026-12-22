import type { StoredCategory } from '../../hooks/useData'
import { categoryColorVars, UNKNOWN_CATEGORY_COLOR } from '../../lib/categoryColor'
import { cn } from '../../lib/cn'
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
  /**
   * "stacked": donut with the total, above a compact list.
   * "overview" (the dashboard): larger rows beside a small donut that names the
   * top category, because the total is already shown in the hero card. It adapts
   * to the width of its card, not the window.
   */
  layout?: 'stacked' | 'overview'
}

const percent = (share: number) => (share > 0 && share < 0.01 ? '<1%' : `${Math.round(share * 100)}%`)

/** Donut + ranked list with share bars. The list itself is readable text, not just colour. */
export function CategoryBreakdown({
  totals,
  categoriesById,
  totalMinor,
  currency,
  limit,
  donutSize = 180,
  layout = 'stacked',
}: CategoryBreakdownProps) {
  const overview = layout === 'overview'
  const slices = totals.map((t) => {
    const category = categoriesById.get(t.categoryId)
    return {
      categoryId: t.categoryId,
      name: category?.name ?? 'Unknown',
      color: category?.color ?? UNKNOWN_CATEGORY_COLOR,
      icon: category?.icon ?? ('circle-ellipsis' as const),
      totalMinor: t.totalMinor,
      share: t.share,
      count: t.count,
    }
  })

  const shown = limit ? slices.slice(0, limit) : slices
  const hidden = limit ? slices.slice(limit) : []
  const hiddenTotal = hidden.reduce((s, x) => s + x.totalMinor, 0)
  const top = slices[0]
  // One category is a full ring, which says nothing the list doesn't.
  const showDonut = !overview || slices.length > 1

  return (
    <div className={cn(overview && '@container')}>
      <div className={cn(overview && 'grid items-center gap-6 @lg:gap-8', overview && showDonut && '@lg:grid-cols-[auto_1fr]')}>
        {showDonut ? (
          <CategoryDonut
            slices={slices}
            totalMinor={totalMinor}
            currency={currency}
            size={donutSize}
            center={overview && top ? { value: percent(top.share), label: top.name } : undefined}
          />
        ) : null}

        <ul className={cn(overview ? 'grid gap-x-10 gap-y-4 @4xl:grid-cols-2' : 'mt-5 space-y-3')}>
          {shown.map((s) => (
            <li key={s.categoryId} className="flex items-center gap-3">
              <CategoryIcon icon={s.icon} color={s.color} size={overview ? 'md' : 'sm'} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="truncate font-medium text-ink">{s.name}</span>
                  <span className="tabular shrink-0 font-medium text-ink">{formatMinor(s.totalMinor, currency)}</span>
                </div>
                <div className={cn('flex items-center gap-2', overview ? 'mt-1' : 'mt-1.5')}>
                  <div className={cn('flex-1 overflow-hidden rounded-full', overview ? 'h-2.5 bg-line' : 'h-1.5 bg-elevated')}>
                    <div
                      className={cn(
                        'category-color h-full rounded-full bg-(--category) transition-[width] duration-500 ease-out-soft',
                        overview && 'fill-in',
                      )}
                      style={{ ...categoryColorVars(s.color), width: `${Math.max(s.share * 100, overview ? 2 : 1)}%` }}
                    />
                  </div>
                  <span className={cn('tabular w-9 shrink-0 text-right text-muted', overview ? 'text-[13px]' : 'text-xs')}>{percent(s.share)}</span>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {hidden.length > 0 ? (
        <p className={cn('text-muted', overview ? 'mt-4 text-[13px]' : 'mt-3 text-xs')}>
          + {hidden.length} more {hidden.length === 1 ? 'category' : 'categories'} · {formatMinor(hiddenTotal, currency)}
        </p>
      ) : null}
      <ChartDataTable
        caption="Spending by category"
        columns={['Category', 'Amount', 'Share', 'Transactions']}
        rows={slices.map((s) => [s.name, formatMinor(s.totalMinor, currency), percent(s.share), s.count])}
      />
    </div>
  )
}
