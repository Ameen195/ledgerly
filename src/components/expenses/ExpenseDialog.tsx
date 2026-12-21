import { FileQuestion } from 'lucide-react'
import { addExpense, deleteExpense, restoreExpense, updateExpense, writeWithBudgetCheck } from '../../db/repositories'
import { requestPersistenceOnce } from '../../db/persistence'
import { useCategories, useCurrency, useExpense, type StoredExpense } from '../../hooks/useData'
import { describeWriteError } from '../../lib/dbErrors'
import type { BudgetCrossing } from '../../lib/budget'
import { formatMonthLabel, monthOf, todayIso } from '../../lib/dates'
import { formatMinor, minorToDecimalString } from '../../lib/money'
import type { ExpenseFormValues } from '../../lib/validation'
import { toast } from '../../store/toastStore'
import { useUiStore } from '../../store/uiStore'
import type { ExpenseInput } from '../../types/domain'
import { Button } from '../ui/Button'
import { Dialog } from '../ui/Dialog'
import { EmptyState } from '../ui/EmptyState'
import { ListSkeleton } from '../ui/Skeleton'
import { ExpenseForm } from './ExpenseForm'

/**
 * The single add/edit expense dialog, mounted once in the app shell and
 * opened from anywhere through the UI store (sidebar, bottom nav, lists).
 */
export function ExpenseDialog() {
  const dialog = useUiStore((s) => s.expenseDialog)
  const close = useUiStore((s) => s.closeExpenseDialog)
  const open = dialog.mode !== 'closed'

  return (
    <Dialog
      open={open}
      onClose={close}
      title={dialog.mode === 'edit' ? 'Edit expense' : 'Add expense'}
      closeOnBackdrop={false}
    >
      {dialog.mode === 'add' ? <AddExpense onDone={close} /> : null}
      {dialog.mode === 'edit' ? <EditExpense key={dialog.expenseId} expenseId={dialog.expenseId} onDone={close} /> : null}
    </Dialog>
  )
}

function AddExpense({ onDone }: { onDone: () => void }) {
  const categories = useCategories()
  const currency = useCurrency()
  if (!categories) return <ListSkeleton rows={3} label="Loading categories" />

  const initialValues: ExpenseFormValues = { amount: '', categoryId: '', note: '', date: todayIso() }

  const handleSubmit = async (input: ExpenseInput) => {
    try {
      const month = monthOf(input.date)
      const check = await writeWithBudgetCheck(month, () => addExpense(input))
      announceSave('Expense added', check, month, currency)
      onDone()
      void requestPersistenceOnce()
    } catch (error) {
      toast.error(describeWriteError(error))
    }
  }

  return (
    <ExpenseForm
      initialValues={initialValues}
      categories={categories}
      currency={currency}
      submitLabel="Add expense"
      onSubmit={handleSubmit}
      onCancel={onDone}
    />
  )
}

function EditExpense({ expenseId, onDone }: { expenseId: number; onDone: () => void }) {
  const categories = useCategories()
  const currency = useCurrency()
  const expense = useExpense(expenseId)

  if (!categories || expense === undefined) return <ListSkeleton rows={3} label="Loading expense" />
  if (expense === null) {
    return (
      <EmptyState
        icon={FileQuestion}
        title="This expense no longer exists"
        description="It may have been deleted in another tab."
        action={<Button onClick={onDone}>Close</Button>}
        className="py-6"
      />
    )
  }

  const initialValues: ExpenseFormValues = {
    amount: minorToDecimalString(expense.amountMinor),
    categoryId: String(expense.categoryId),
    note: expense.note,
    date: expense.date,
  }

  const handleSubmit = async (input: ExpenseInput) => {
    try {
      const month = monthOf(input.date)
      const check = await writeWithBudgetCheck(month, () => updateExpense(expenseId, input))
      announceSave('Changes saved', check, month, currency)
      onDone()
    } catch (error) {
      toast.error(describeWriteError(error))
    }
  }

  const handleDelete = async () => {
    const snapshot: StoredExpense = expense
    try {
      await deleteExpense(expenseId)
      onDone()
      toast.success('Expense deleted', {
        action: {
          label: 'Undo',
          onAction: () => {
            restoreExpense(snapshot).then(
              () => toast.success('Expense restored'),
              (error: unknown) => toast.error(describeWriteError(error)),
            )
          },
        },
      })
    } catch (error) {
      toast.error(describeWriteError(error))
    }
  }

  return (
    <ExpenseForm
      initialValues={initialValues}
      categories={categories}
      currency={currency}
      submitLabel="Save changes"
      onSubmit={handleSubmit}
      onCancel={onDone}
      onDelete={handleDelete}
    />
  )
}

/** One toast per save; it becomes a warning when the save crossed a budget threshold. */
function announceSave(
  message: string,
  check: { crossing: BudgetCrossing; afterMinor: number; limitMinor: number | null },
  month: string,
  currency: string,
) {
  const monthName = formatMonthLabel(month).split(' ')[0]
  if (check.crossing === 'crossed-limit' && check.limitMinor !== null) {
    const over = formatMinor(check.afterMinor - check.limitMinor, currency)
    toast.warning(`${message}. You're now ${over} over your ${monthName} budget.`)
  } else if (check.crossing === 'crossed-warning' && check.limitMinor !== null) {
    const pct = Math.round((check.afterMinor / check.limitMinor) * 100)
    toast.warning(`${message}. You've used ${pct}% of your ${monthName} budget.`)
  } else {
    toast.success(message)
  }
}
