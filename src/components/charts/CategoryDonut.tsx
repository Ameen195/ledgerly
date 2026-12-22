import { Pie, PieChart, Sector, Tooltip } from 'recharts'
import { useChartAnimation } from '../../hooks/useChartAnimation'
import { useThemeColors } from '../../hooks/useThemeColors'
import { categoryDisplayColors, UNKNOWN_CATEGORY_COLOR } from '../../lib/categoryColor'
import { formatMinor } from '../../lib/money'
import { ChartTooltipCard } from './ChartTooltip'

export interface DonutSlice {
  categoryId: number
  name: string
  color: string
  totalMinor: number
  share: number
}

interface CategoryDonutProps {
  slices: DonutSlice[]
  totalMinor: number
  currency: string
  size?: number
  /** Text for the middle; the month total when left out. */
  center?: { label: string; value: string }
}

/** Category share donut with the month total (or `center`) in the middle. */
export default function CategoryDonut({ slices, totalMinor, currency, size = 200, center }: CategoryDonutProps) {
  const animate = useChartAnimation(slices.map((s) => `${s.name}:${s.share}`).join('|'))
  const colors = useThemeColors()

  return (
    <figure className="relative mx-auto" style={{ width: size, height: size }}>
      <figcaption className="sr-only">
        Spending by category: {slices.map((s) => `${s.name} ${Math.round(s.share * 100)}%`).join(', ')}.
      </figcaption>
      {/*
        Not focusable: the same data is in the figcaption and in the category
        list beside the chart, so a tab stop here would only be an unnamed extra.
      */}
      <PieChart width={size} height={size} accessibilityLayer={false}>
        <Pie
          rootTabIndex={-1}
          data={slices}
          dataKey="totalMinor"
          nameKey="name"
          innerRadius="68%"
          outerRadius="100%"
          paddingAngle={slices.length > 1 ? 2 : 0}
          cornerRadius={slices.length > 1 ? 4 : 0}
          stroke={slices.length > 1 ? colors.surface : 'none'}
          strokeWidth={2}
          startAngle={90}
          endAngle={-270}
          isAnimationActive={animate}
          animationDuration={500}
          shape={(props) => <Sector {...props} fill={categoryDisplayColors(slices[props.index]?.color ?? UNKNOWN_CATEGORY_COLOR)[colors.theme]} />}
        />
        <Tooltip
          cursor={false}
          content={({ active, payload }) => {
            const slice = active ? (payload?.[0]?.payload as DonutSlice | undefined) : undefined
            if (!slice) return null
            return (
              <ChartTooltipCard title={slice.name}>
                {formatMinor(slice.totalMinor, currency)}{' '}
                <span className="font-normal text-muted">· {Math.round(slice.share * 100)}%</span>
              </ChartTooltipCard>
            )
          }}
        />
      </PieChart>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 grid place-items-center text-center">
        {center ? (
          <div style={{ maxWidth: size * 0.58 }}>
            <p className="tabular text-xl leading-tight font-semibold text-ink">{center.value}</p>
            <p className="truncate text-xs text-muted">{center.label}</p>
          </div>
        ) : (
          <div>
            <p className="text-xs text-muted">Total</p>
            <p className="tabular mt-0.5 text-lg font-medium text-ink">
              {formatMinor(totalMinor, currency, { compact: totalMinor >= 10_000_000 })}
            </p>
          </div>
        )}
      </div>
    </figure>
  )
}
