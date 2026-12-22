import { Bar, BarChart, CartesianGrid, Rectangle, Tooltip, XAxis, YAxis } from 'recharts'
import { useChartAnimation } from '../../hooks/useChartAnimation'
import { useThemeColors } from '../../hooks/useThemeColors'
import { axisTicks } from '../../lib/axis'
import { formatShortDate } from '../../lib/dates'
import { formatMinor } from '../../lib/money'
import type { DailyTotal } from '../../lib/summary'
import { ChartTooltipCard } from './ChartTooltip'

interface DailyBarChartProps {
  days: DailyTotal[]
  currency: string
  /** "YYYY-MM-DD" of the biggest day, the only bar in the accent colour. */
  peakDate?: string
  height?: number
}

/** Spending per day of the month. Blue-gray bars, only the biggest day in gold. */
export default function DailyBarChart({ days, currency, peakDate, height = 240 }: DailyBarChartProps) {
  const animate = useChartAnimation(days.map((d) => d.totalMinor).join(','))
  const colors = useThemeColors()
  const last = days.length
  const ticks = [1, 5, 10, 15, 20, 25, last].filter((d, i, all) => d <= last && all.indexOf(d) === i)
  const amounts = axisTicks(Math.max(...days.map((d) => d.totalMinor)))

  return (
    <figure style={{ height }} className="chart-reveal w-full">
      <figcaption className="sr-only">Daily spending bar chart. Use “View as table” below for exact values.</figcaption>
      <BarChart
        data={days}
        responsive
        style={{ width: '100%', height }}
        margin={{ top: 8, right: 4, bottom: 0, left: 0 }}
        accessibilityLayer
        // Names the focusable chart (otherwise it's announced as its tick labels).
        title="Daily spending chart. Use the left and right arrow keys to show each day’s total."
      >
        <CartesianGrid vertical={false} stroke={colors.line} />
        <XAxis
          dataKey="day"
          ticks={ticks}
          interval={0}
          tickLine={false}
          axisLine={false}
          tick={{ fill: colors.muted, fontSize: 12 }}
          dy={6}
        />
        <YAxis
          width={52}
          ticks={amounts}
          domain={[0, amounts.at(-1) ?? 0]}
          interval={0}
          tickLine={false}
          axisLine={false}
          allowDecimals={false}
          tick={{ fill: colors.muted, fontSize: 12 }}
          tickFormatter={(v: number) => (v === 0 ? '0' : formatMinor(v, currency, { compact: true }))}
        />
        <Tooltip
          cursor={{ fill: colors.elevated, radius: 4 }}
          content={({ active, payload }) => {
            const day = active ? (payload?.[0]?.payload as DailyTotal | undefined) : undefined
            if (!day) return null
            return <ChartTooltipCard title={formatShortDate(day.date)}>{formatMinor(day.totalMinor, currency)}</ChartTooltipCard>
          }}
        />
        <Bar
          dataKey="totalMinor"
          name="Spent"
          radius={[4, 4, 0, 0]}
          maxBarSize={24}
          minPointSize={(value) => (typeof value === 'number' && value > 0 ? 2 : 0)}
          isAnimationActive={animate}
          animationDuration={500}
          shape={(props) => <Rectangle {...props} fill={days[props.index]?.date === peakDate ? colors.accent : colors.chartBar} />}
        />
      </BarChart>
    </figure>
  )
}
