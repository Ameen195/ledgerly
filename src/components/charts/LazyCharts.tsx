import { lazy, Suspense, useRef, type ComponentProps } from 'react'
import { useNearViewport } from '../../hooks/useNearViewport'
import { Skeleton } from '../ui/Skeleton'

/**
 * Recharts is the heaviest dependency, so charts load in their own chunk,
 * after the page shell has rendered, and mount only when they come near the
 * screen (charts below the fold cost nothing during page load). The
 * placeholder has the chart's exact size, so nothing jumps when the chart
 * appears (no layout shift). The chunks are precached, so this works offline.
 */
const CategoryDonutImpl = lazy(() => import('./CategoryDonut'))
const DailyBarChartImpl = lazy(() => import('./DailyBarChart'))
const SpendingPaceChartImpl = lazy(() => import('./SpendingPaceChart'))

export function CategoryDonut(props: ComponentProps<typeof CategoryDonutImpl>) {
  const size = props.size ?? 200
  const ref = useRef<HTMLDivElement>(null)
  const near = useNearViewport(ref)
  const fallback = <Skeleton className="mx-auto rounded-full" style={{ width: size, height: size }} />
  return (
    <div ref={ref}>
      {near ? (
        <Suspense fallback={fallback}>
          <CategoryDonutImpl {...props} />
        </Suspense>
      ) : (
        fallback
      )}
    </div>
  )
}

export function SpendingPaceChart(props: ComponentProps<typeof SpendingPaceChartImpl>) {
  const height = props.height ?? 200
  const ref = useRef<HTMLDivElement>(null)
  const near = useNearViewport(ref)
  const fallback = <Skeleton className="w-full" style={{ height }} />
  return (
    <div ref={ref}>
      {near ? (
        <Suspense fallback={fallback}>
          <SpendingPaceChartImpl {...props} />
        </Suspense>
      ) : (
        fallback
      )}
    </div>
  )
}

export function DailyBarChart(props: ComponentProps<typeof DailyBarChartImpl>) {
  const height = props.height ?? 220
  const ref = useRef<HTMLDivElement>(null)
  const near = useNearViewport(ref)
  const fallback = <Skeleton className="w-full" style={{ height }} />
  return (
    <div ref={ref}>
      {near ? (
        <Suspense fallback={fallback}>
          <DailyBarChartImpl {...props} />
        </Suspense>
      ) : (
        fallback
      )}
    </div>
  )
}
