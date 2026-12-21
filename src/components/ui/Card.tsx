import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '../../lib/cn'

interface CardProps extends HTMLAttributes<HTMLElement> {
  /** Render as a <section> (with a heading inside) or a plain <div>. */
  as?: 'section' | 'div' | 'article'
  padded?: boolean
}

export function Card({ as: Tag = 'div', padded = true, className, ...rest }: CardProps) {
  return (
    <Tag
      className={cn('rounded-card border border-line bg-surface shadow-card', padded && 'p-4 sm:p-5', className)}
      {...rest}
    />
  )
}

interface CardHeaderProps {
  title: string
  /** id used by aria-labelledby on the parent section. */
  id?: string
  action?: ReactNode
  description?: ReactNode
}

export function CardHeader({ title, id, action, description }: CardHeaderProps) {
  return (
    <div className="mb-4 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 id={id} className="text-sm font-semibold text-ink">
          {title}
        </h2>
        {description ? <p className="mt-0.5 text-xs text-muted">{description}</p> : null}
      </div>
      {action}
    </div>
  )
}
