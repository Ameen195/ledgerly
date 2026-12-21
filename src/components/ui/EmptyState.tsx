import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'

interface EmptyStateProps {
  icon: LucideIcon
  title: string
  description?: ReactNode
  action?: ReactNode
  className?: string
  tone?: 'neutral' | 'danger'
}

/** Used for empty lists, no search results and recoverable errors. */
export function EmptyState({ icon: Icon, title, description, action, className, tone = 'neutral' }: EmptyStateProps) {
  return (
    <div
      role={tone === 'danger' ? 'alert' : undefined}
      className={cn('flex flex-col items-center px-6 py-12 text-center', className)}
    >
      <span
        className={cn(
          'grid size-12 place-items-center rounded-full',
          tone === 'danger' ? 'bg-danger-soft text-danger' : 'bg-elevated text-muted',
        )}
      >
        <Icon aria-hidden="true" className="size-6" strokeWidth={1.5} />
      </span>
      <p className="mt-4 text-base font-semibold text-ink">{title}</p>
      {description ? <p className="mt-1 max-w-sm text-sm text-muted">{description}</p> : null}
      {action ? <div className="mt-5 flex flex-wrap justify-center gap-2">{action}</div> : null}
    </div>
  )
}
