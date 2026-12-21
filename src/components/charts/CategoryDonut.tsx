import { Pie, PieChart, Sector, Tooltip } from 'recharts'
import { useChartAnimation } from '../../hooks/useChartAnimation'
import { useThemeColors } from '../../hooks/useThemeColors'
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
}

/** Category share donut with the month total in the middle. */
export default function CategoryDonut({ slices, totalMinor, currency, size = 200 }: CategoryDonutProps) {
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
          shape={(props) => <Sector {...props} fill={slices[props.index]?.color} />}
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
        <div>
          <p className="text-[11px] font-medium tracking-wide text-muted uppercase">Total</p>
          <p className="tabular mt-0.5 text-lg font-semibold tracking-tight text-ink">
            {formatMinor(totalMinor, currency, { compact: totalMinor >= 10_000_000 })}
          </p>
        </div>
      </div>
    </figure>
  )
}
