import { useId, useState } from 'react'
import { deleteCategory } from '../../db/repositories'
import type { StoredCategory } from '../../hooks/useData'
import { canDeleteCategory, reassignmentTargets } from '../../lib/categoryManagement'
import { describeWriteError } from '../../lib/dbErrors'
import { toast } from '../../store/toastStore'
import { useUiStore } from '../../store/uiStore'
import { ConfirmDialog } from '../ui/ConfirmDialog'
import { controlClasses } from '../ui/formStyles'

interface Props {
  category: StoredCategory
  categories: StoredCategory[]
  expenseCount: number
  onClose: () => void
}

/**
 * Delete a category. If it has expenses, the user picks where they go
 * ("Other" by default); the move and the delete happen in one transaction.
 */
export function DeleteCategoryDialog({ category, categories, expenseCount, onClose }: Props) {
  const targets = reassignmentTargets(categories, category.id)
  const [targetId, setTargetId] = useState<number | undefined>(targets[0]?.id)
  const [error, setError] = useState<string>()
  const selectId = useId()
  const check = canDeleteCategory(category)
  const clearFilterIfDeleted = () => {
    const { expenseFilters, setExpenseCategory } = useUiStore.getState()
    if (expenseFilters.categoryId === category.id) setExpenseCategory(null)
  }

  const confirm = async () => {
    if (!check.ok) return
    setError(undefined)
    try {
      const moved = await deleteCategory(category.id, expenseCount > 0 ? targetId : undefined)
      clearFilterIfDeleted()
      const target = categories.find((c) => c.id === targetId)
      toast.success(
        moved > 0
          ? `“${category.name}” deleted. ${moved.toLocaleString('en-IN')} ${moved === 1 ? 'expense' : 'expenses'} moved to ${target?.name ?? 'Other'}.`
          : `“${category.name}” deleted.`,
      )
      onClose()
    } catch (err) {
      setError(describeWriteError(err).replace(/^Not saved: /, ''))
    }
  }

  return (
    <ConfirmDialog
      open
      title={`Delete “${category.name}”?`}
      description={
        expenseCount === 0
          ? 'No expenses use this category.'
          : `${expenseCount.toLocaleString('en-IN')} ${expenseCount === 1 ? 'expense uses' : 'expenses use'} this category. They’ll be kept and moved, not deleted.`
      }
      confirmLabel={expenseCount > 0 ? 'Move and delete' : 'Delete category'}
      onConfirm={confirm}
      onClose={onClose}
      confirmDisabled={!check.ok || (expenseCount > 0 && targetId === undefined)}
    >
      {expenseCount > 0 ? (
        <div>
          <label htmlFor={selectId} className="mb-1.5 block text-sm font-medium text-ink">
            Move {expenseCount === 1 ? 'it' : 'them'} to
          </label>
          <select id={selectId} value={targetId ?? ''} onChange={(e) => setTargetId(Number(e.target.value))} className={controlClasses(false, 'h-11')}>
            {targets.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      ) : null}
      {error ? (
        <p role="alert" className="mt-3 rounded-control bg-danger-soft px-3 py-2.5 text-sm text-danger">
          Nothing was changed. {error}
        </p>
      ) : null}
    </ConfirmDialog>
  )
}
