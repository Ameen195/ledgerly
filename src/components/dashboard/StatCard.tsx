import type { ReactNode } from 'react'
import { DashboardCard } from './DashboardCard'

interface StatCardProps {
  label: string
  value: ReactNode
  /** One short line that puts the value in context. Every card has one, so a row of them lines up. */
  detail: ReactNode
}

/** A small labelled figure. Uses <dl> semantics: the label describes the value. */
export function StatCard({ label, value, detail }: StatCardProps) {
  return (
    <DashboardCard>
      <dl>
        <dt className="text-xs font-medium text-muted">{label}</dt>
        <dd className="tabular mt-1 text-xl font-semibold whitespace-nowrap text-ink max-[359px]:text-base">{value}</dd>
        <dd className="mt-1 text-xs leading-snug text-muted sm:text-[13px]">{detail}</dd>
      </dl>
    </DashboardCard>
  )
}
