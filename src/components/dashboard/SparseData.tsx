import { CalendarDays, FileUp, Plus, ReceiptText, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import type { StoredCategory, StoredExpense } from '../../hooks/useData'
import { formatMonthLabel, shiftMonth } from '../../lib/dates'
import { formatMinor } from '../../lib/money'
import { sumMinor, totalsByCategory } from '../../lib/summary'
import { useUiStore } from '../../store/uiStore'
import { Button, ButtonLink } from '../ui/Button'
import { EmptyState } from '../ui/EmptyState'
import { DashboardCard } from './DashboardCard'

/** Up to this many expenses in a month, the dashboard shows a tip beside the categories. */
export const SPARSE_LIMIT = 5

const monthName = (month: string) => formatMonthLabel(month).split(' ')[0]

interface StartCardProps {
  month: string
  /** False until the very first expense is recorded. */
  hasHistory: boolean
  onImport: () => void
}

/** Replaces the chart and categories while the month is empty: one clear next step. */
export function StartCard({ month, hasHistory, onImport }: StartCardProps) {
  const openAddExpense = useUiStore((s) => s.openAddExpense)
  return (
    <DashboardCard labelledBy="start-title" className="grid place-items-center">
      <h2 id="start-title" className="sr-only">
        Getting started
      </h2>
      <EmptyState
        icon={ReceiptText}
        title={hasHistory ? `No spending in ${monthName(month)} yet` : 'Add your first expense'}
        description={
          hasHistory
            ? 'Your pace chart and categories start with the first expense this month.'
            : 'Your pace chart and categories build up from there. Everything stays on this device.'
        }
        action={
          <>
            <Button variant="secondary" onClick={openAddExpense} leadingIcon={<Plus aria-hidden="true" className="size-4" />}>
              Add expense
            </Button>
            {hasHistory ? null : (
              <Button variant="ghost" onClick={onImport}>
                Import a file
              </Button>
            )}
          </>
        }
      />
    </DashboardCard>
  )
}

interface SparseTipProps {
  month: string
  transactionCount: number
  previousExpenses: StoredExpense[]
  categoriesById: Map<number, StoredCategory>
  currency: string
  onImport: () => void
}

/**
 * Fills the space beside a short category list with something useful: last
 * month's result early in a month, or a way to bring in older expenses when
 * there is no last month to show.
 */
export function SparseTip({ month, transactionCount, previousExpenses, categoriesById, currency, onImport }: SparseTipProps) {
  const setSelectedMonth = useUiStore((s) => s.setSelectedMonth)
  const previousMonth = shiftMonth(month, -1)
  const top = totalsByCategory(previousExpenses)[0]

  if (top) {
    const topName = categoriesById.get(top.categoryId)?.name ?? 'Unknown'
    return (
      <Tip
        icon={CalendarDays}
        title={`${monthName(previousMonth)} in short`}
        action={
          <ButtonLink to="/insights" variant="secondary" size="sm" onClick={() => setSelectedMonth(previousMonth)}>
            See {monthName(previousMonth)}
          </ButtonLink>
        }
      >
        You spent <Figure>{formatMinor(sumMinor(previousExpenses), currency)}</Figure>. The biggest part was {topName}, at{' '}
        <Figure>{Math.round(top.share * 100)}%</Figure>.
      </Tip>
    )
  }

  return (
    <Tip
      icon={FileUp}
      title="Fill in the picture"
      action={
        <Button variant="secondary" size="sm" onClick={onImport}>
          Import a file
        </Button>
      }
    >
      {transactionCount === 1 ? 'One expense is a start.' : `${transactionCount} expenses are a start.`} If you kept records elsewhere, import a CSV
      and compare months right away.
    </Tip>
  )
}

function Figure({ children }: { children: ReactNode }) {
  return <span className="tabular font-medium text-ink">{children}</span>
}

function Tip({ icon: Icon, title, action, children }: { icon: LucideIcon; title: string; action: ReactNode; children: ReactNode }) {
  return (
    <DashboardCard labelledBy="tip-title" className="flex flex-col items-start justify-center">
      <span className="grid size-10 place-items-center rounded-full bg-elevated text-muted">
        <Icon aria-hidden="true" className="size-5" strokeWidth={1.75} />
      </span>
      <h2 id="tip-title" className="mt-4 text-base font-semibold text-ink">
        {title}
      </h2>
      <p className="mt-1 max-w-prose text-sm text-muted">{children}</p>
      <div className="mt-4">{action}</div>
    </DashboardCard>
  )
}
