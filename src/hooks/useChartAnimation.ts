import { useState } from 'react'
import { usePrefersReducedMotion } from './usePrefersReducedMotion'

/**
 * Whether a chart should animate. Charts animate when their data changes
 * (switching months, adding an expense) but not when they first appear, and
 * never with reduced motion.
 *
 * Why not on first appearance: Recharts animates by re-rendering the chart on
 * every frame. On page load that was ~55 extra React commits over about a
 * second (Dashboard and Insights, measured), which Lighthouse counted as
 * blocking time for returning users.
 *
 * `dataKey` summarises the data's values, so a re-render with equal data
 * (the parent recomputes arrays on every render) doesn't count as a change.
 */
export function useChartAnimation(dataKey: string): boolean {
  const reducedMotion = usePrefersReducedMotion()
  const [previousKey, setPreviousKey] = useState(dataKey)
  const [changed, setChanged] = useState(false)

  // Storing information from previous renders (React's documented pattern):
  // React re-renders immediately with the new state, before painting.
  if (dataKey !== previousKey) {
    setPreviousKey(dataKey)
    setChanged(true)
  }

  return changed && !reducedMotion
}
