import { Bar, BarChart, CartesianGrid, Rectangle, Tooltip, XAxis, YAxis } from 'recharts'
import { useChartAnimation } from '../../hooks/useChartAnimation'
import { useThemeColors } from '../../hooks/useThemeColors'
import { formatShortDate } from '../../lib/dates'
import { formatMinor } from '../../lib/money'
import type { DailyTotal } from '../../lib/summary'
import { ChartTooltipCard } from './ChartTooltip'

interface DailyBarChartProps {
  days: DailyTotal[]
  currency: string
  /** "YYYY-MM-DD": this bar is drawn at full strength. */
  highlightDate?: string
  height?: number
}

/** Spending per day of the month. Neutral bars, only today in gold. */
export default function DailyBarChart({ days, currency, highlightDate, height = 220 }: DailyBarChartProps) {
  const animate = useChartAnimation(days.map((d) => d.totalMinor).join(','))
  const colors = useThemeColors()
  const last = days.length
  const ticks = [1, 5, 10, 15, 20, 25, last].filter((d, i, all) => d <= last && all.indexOf(d) === i)

  return (
    <figure style={{ height }} className="w-full">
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
        <CartesianGrid vertical={false} stroke={colors.line} strokeDasharray="3 4" />
        <XAxis
          dataKey="day"
          ticks={ticks}
          interval={0}
          tickLine={false}
          axisLine={false}
          tick={{ fill: colors.muted, fontSize: 11 }}
          dy={6}
        />
        <YAxis
          width={56}
          tickLine={false}
          axisLine={false}
          allowDecimals={false}
          tick={{ fill: colors.muted, fontSize: 11 }}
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
          maxBarSize={18}
          minPointSize={(value) => (typeof value === 'number' && value > 0 ? 2 : 0)}
          isAnimationActive={animate}
          animationDuration={500}
          shape={(props) => {
            const isHighlight = days[props.index]?.date === highlightDate
            return <Rectangle {...props} fill={isHighlight ? colors.accent : colors.muted} fillOpacity={isHighlight ? 1 : 0.55} />
          }}
        />
      </BarChart>
    </figure>
  )
}
