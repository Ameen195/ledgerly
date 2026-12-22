import { Area, CartesianGrid, ComposedChart, Line, ReferenceDot, Tooltip, XAxis, YAxis } from 'recharts'
import { useChartAnimation } from '../../hooks/useChartAnimation'
import { useThemeColors } from '../../hooks/useThemeColors'
import { formatShortDate } from '../../lib/dates'
import { formatMinor, roundDownEstimate } from '../../lib/money'
import { latestPoint, type PacePoint } from '../../lib/pace'
import { ChartTooltipCard } from './ChartTooltip'

interface SpendingPaceChartProps {
  points: PacePoint[]
  currency: string
  height?: number
}

/**
 * Running total for the month against an even spread of the budget. The line
 * stops at today, which is the only mark in the accent colour. The pace line
 * runs to the end of the month, so the chart has a shape from the first expense.
 */
export default function SpendingPaceChart({ points, currency, height = 200 }: SpendingPaceChartProps) {
  const animate = useChartAnimation(points.map((p) => `${p.spentMinor}/${p.paceMinor}`).join(','))
  const colors = useThemeColors()
  const last = points.length
  const ticks = [1, 5, 10, 15, 20, 25, last].filter((d, i, all) => d <= last && all.indexOf(d) === i)
  const latest = latestPoint(points)
  const hasBudget = points.some((p) => p.paceMinor !== null)

  return (
    <figure style={{ height }} className="chart-reveal w-full">
      <figcaption className="sr-only">
        Total spent so far this month{hasBudget ? ', compared with an even spread of your budget' : ''}. Use “View as table” below for exact
        values.
      </figcaption>
      <ComposedChart
        data={points}
        responsive
        style={{ width: '100%', height }}
        margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
        accessibilityLayer
        // Names the focusable chart (otherwise it's announced as its tick labels).
        title="Spending pace chart. Use the left and right arrow keys to move through the days."
      >
        <CartesianGrid vertical={false} stroke={colors.line} />
        <XAxis
          dataKey="day"
          type="number"
          domain={[1, last]}
          ticks={ticks}
          interval={0}
          tickLine={false}
          axisLine={false}
          tick={{ fill: colors.muted, fontSize: 12 }}
          dy={6}
        />
        <YAxis
          width={52}
          tickCount={4}
          tickLine={false}
          axisLine={false}
          allowDecimals={false}
          tick={{ fill: colors.muted, fontSize: 12 }}
          tickFormatter={(v: number) => (v === 0 ? '0' : formatMinor(v, currency, { compact: true }))}
        />
        <Tooltip
          cursor={{ stroke: colors.muted, strokeWidth: 1 }}
          content={({ active, payload }) => {
            const point = active ? (payload?.[0]?.payload as PacePoint | undefined) : undefined
            return point ? <PaceTooltip point={point} currency={currency} /> : null
          }}
        />
        {hasBudget ? (
          <Line
            dataKey="paceMinor"
            type="linear"
            stroke={colors.muted}
            strokeWidth={1.5}
            strokeDasharray="4 4"
            dot={false}
            activeDot={false}
            isAnimationActive={false}
          />
        ) : null}
        <Area
          dataKey="spentMinor"
          type="linear"
          stroke={colors.ink}
          strokeWidth={2}
          strokeLinejoin="round"
          fill={colors.ink}
          fillOpacity={0.07}
          dot={false}
          activeDot={{ r: 4, fill: colors.ink, stroke: colors.surface, strokeWidth: 2 }}
          isAnimationActive={animate}
          animationDuration={500}
        />
        {latest?.spentMinor != null ? (
          <ReferenceDot x={latest.day} y={latest.spentMinor} r={6} fill={colors.accent} stroke={colors.surface} strokeWidth={2} />
        ) : null}
      </ComposedChart>
    </figure>
  )
}

function PaceTooltip({ point, currency }: { point: PacePoint; currency: string }) {
  const rows: [string, number][] = []
  if (point.spentMinor !== null) {
    rows.push(['Spent so far', point.spentMinor])
    if (point.dayMinor > 0) rows.push(['This day', point.dayMinor])
  }
  if (point.paceMinor !== null) rows.push(['Budget pace', roundDownEstimate(point.paceMinor)])
  if (rows.length === 0) return null

  return (
    <ChartTooltipCard title={formatShortDate(point.date)}>
      <dl className="grid grid-cols-[auto_auto] gap-x-4 gap-y-0.5">
        {rows.map(([label, minor]) => (
          <div key={label} className="contents">
            <dt className="font-normal text-muted">{label}</dt>
            <dd className="text-right">{formatMinor(minor, currency)}</dd>
          </div>
        ))}
      </dl>
    </ChartTooltipCard>
  )
}
