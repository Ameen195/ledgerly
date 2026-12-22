/**
 * Axis values from 0 to just past `max`, in round steps (1, 2, 2.5 or 5 times
 * a power of ten) and at most five of them. The chart library's own choices
 * are either uneven (₹6.5K, ₹13K) or leave the top of the chart empty.
 */
export function axisTicks(max: number): number[] {
  if (max <= 0) return [0]
  const smallest = max / 5
  const power = 10 ** Math.floor(Math.log10(smallest))
  const step = ([1, 2, 2.5, 5].find((n) => n * power >= smallest) ?? 10) * power
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step)
}
