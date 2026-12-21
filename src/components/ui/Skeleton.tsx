import type { CSSProperties } from 'react'
import { cn } from '../../lib/cn'

/** Placeholder block shown while data loads. Hidden from screen readers. */
export function Skeleton({ className, style }: { className?: string; style?: CSSProperties }) {
  return <div aria-hidden="true" style={style} className={cn('animate-pulse rounded-control bg-elevated', className)} />
}

/** Skeleton for a list of rows, with a screen-reader loading message. */
export function ListSkeleton({ rows = 5, label = 'Loading' }: { rows?: number; label?: string }) {
  return (
    <div role="status" className="space-y-3">
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3">
          <Skeleton className="size-10 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-1/3" />
            <Skeleton className="h-3 w-1/5" />
          </div>
          <Skeleton className="h-4 w-16" />
        </div>
      ))}
    </div>
  )
}

/**
 * Placeholder for a whole page's content while its data loads. Pages show
 * this instead of per-card skeletons so the real content appears in one
 * piece: nothing already on screen moves when the data arrives (no layout shift).
 */
export function PageContentSkeleton({ label, columns = 'split' }: { label: string; columns?: 'split' | 'single' }) {
  return (
    <div role="status" className={cn('grid gap-4 lg:gap-5', columns === 'split' && 'lg:grid-cols-2 xl:grid-cols-3')}>
      <span className="sr-only">{label}</span>
      <Skeleton className={cn('h-80 rounded-card', columns === 'split' && 'xl:col-span-2')} />
      <Skeleton className="h-80 rounded-card" />
    </div>
  )
}
