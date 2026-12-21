import type { ReactNode } from 'react'
import { Card } from '../ui/Card'

interface StatCardProps {
  label: string
  value: ReactNode
  footnote?: ReactNode
}

/** A small labelled figure. Uses <dl> semantics: the label describes the value. */
export function StatCard({ label, value, footnote }: StatCardProps) {
  return (
    <Card>
      <dl>
        <dt className="text-xs font-medium text-muted">{label}</dt>
        <dd className="tabular mt-1.5 text-xl font-semibold tracking-tight text-ink">{value}</dd>
        {footnote ? <dd className="mt-1 text-xs text-muted">{footnote}</dd> : null}
      </dl>
    </Card>
  )
}
