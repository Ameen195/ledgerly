import type { ReactNode } from 'react'

/** Shared tooltip card for charts, matching the app's surfaces. */
export function ChartTooltipCard({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <div className="rounded-control border border-line bg-surface px-3 py-2 text-xs shadow-overlay">
      <p className="font-medium text-muted">{title}</p>
      <div className="tabular mt-0.5 text-sm font-semibold text-ink">{children}</div>
    </div>
  )
}
