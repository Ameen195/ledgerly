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
  currency: string
  /** Show at most this many rows in the legend (the rest are summed into "More"). */
  limit?: number
}

const percent = (share: number) => (share > 0 && share < 0.01 ? '<1%' : `${Math.round(share * 100)}%`)

/**
 * Small donut + ranked list with share bars. The list itself is readable text,
 * not just colour. The donut names the top category, because both pages already
 * show the total at the top. It adapts to the width of its card, not the window.
 */
export function CategoryBreakdown({ totals, categoriesById, currency, limit }: CategoryBreakdownProps) {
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
  const showDonut = top !== undefined && slices.length > 1

  return (
    <div className="@container">
      <div className={cn('grid items-center gap-6 @lg:gap-8', showDonut && '@lg:grid-cols-[auto_1fr]')}>
        {showDonut ? (
          <CategoryDonut
            slices={slices}
            currency={currency}
            size={144}
            center={{ value: percent(top.share), label: top.name }}
          />
        ) : null}

        <ul className="grid gap-x-10 gap-y-4 @4xl:grid-cols-2">
          {shown.map((s) => (
            <li key={s.categoryId} className="flex items-center gap-3">
              <CategoryIcon icon={s.icon} color={s.color} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="truncate font-medium text-ink">{s.name}</span>
                  <span className="tabular shrink-0 font-medium text-ink">{formatMinor(s.totalMinor, currency)}</span>
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-line">
                    <div
                      className="category-color fill-in h-full rounded-full bg-(--category) transition-[width] duration-500 ease-out-soft"
                      style={{ ...categoryColorVars(s.color), width: `${Math.max(s.share * 100, 2)}%` }}
                    />
                  </div>
                  <span className="tabular w-9 shrink-0 text-right text-[13px] text-muted">{percent(s.share)}</span>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {hidden.length > 0 ? (
        <p className="mt-4 text-[13px] text-muted">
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
