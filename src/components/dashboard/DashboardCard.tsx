import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'
import { Card } from '../ui/Card'

interface DashboardCardProps {
  /** id of the heading inside the card. Leave out for a card without one, such as a single figure. */
  labelledBy?: string
  className?: string
  children: ReactNode
}

/** The standard card on the Dashboard and Insights: fills its grid cell and lifts slightly on hover. */
export function DashboardCard({ labelledBy, className, children }: DashboardCardProps) {
  return (
    <Card
      as={labelledBy ? 'section' : 'div'}
      padded={false}
      aria-labelledby={labelledBy}
      className={cn(
        'h-full p-4 transition-[border-color,box-shadow] duration-200 ease-out-soft hover:border-line-strong hover:shadow-raised sm:p-6',
        className,
      )}
    >
      {children}
    </Card>
  )
}
