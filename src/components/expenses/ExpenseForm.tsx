import { Trash2 } from 'lucide-react'
import { useMemo, useRef, useState, type FormEvent } from 'react'
import type { StoredCategory } from '../../hooks/useData'
import { todayIso } from '../../lib/dates'
import { currencySymbol } from '../../lib/money'
import {
  EARLIEST_DATE,
  NOTE_MAX_LENGTH,
  validateExpense,
  type ExpenseField,
  type ExpenseFormValues,
  type FieldErrors,
} from '../../lib/validation'
import type { ExpenseInput } from '../../types/domain'
import { Button } from '../ui/Button'
import { Field } from '../ui/Field'
import { controlClasses } from '../ui/formStyles'
import { CategoryPicker } from './CategoryPicker'

interface ExpenseFormProps {
  initialValues: ExpenseFormValues
  categories: StoredCategory[]
  currency: string
  submitLabel: string
  onSubmit: (input: ExpenseInput) => Promise<void>
  onCancel: () => void
  /** Present when editing: enables the inline delete confirmation. */
  onDelete?: () => Promise<void>
}

export function ExpenseForm({
  initialValues,
  categories,
  currency,
  submitLabel,
  onSubmit,
  onCancel,
  onDelete,
}: ExpenseFormProps) {
  const [values, setValues] = useState(initialValues)
  const [submitted, setSubmitted] = useState(false)
  const [saving, setSaving] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  const refs = {
    amount: useRef<HTMLInputElement>(null),
    categoryId: useRef<HTMLInputElement>(null),
    note: useRef<HTMLInputElement>(null),
    date: useRef<HTMLInputElement>(null),
  }

  const today = todayIso()
  const categoryIds = useMemo(() => new Set(categories.map((c) => c.id)), [categories])
  const result = validateExpense(values, { categoryIds, today })
  // Show errors only after the first submit attempt, then live as the user fixes them.
  const errors: FieldErrors<ExpenseField> = submitted && !result.ok ? result.errors : {}

  const set = (field: ExpenseField) => (value: string) => setValues((v) => ({ ...v, [field]: value }))

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setSubmitted(true)
    if (!result.ok) {
      const order: ExpenseField[] = ['amount', 'categoryId', 'date', 'note']
      const first = order.find((f) => result.errors[f])
      if (first) refs[first].current?.focus()
      return
    }
    setSaving(true)
    try {
      await onSubmit(result.value)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!onDelete) return
    setSaving(true)
    try {
      await onDelete()
    } finally {
      setSaving(false)
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-5">
      <Field label="Amount" error={errors.amount}>
        {(control) => (
          <div className="relative">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 grid w-11 place-items-center text-lg text-muted"
            >
              {currencySymbol(currency)}
            </span>
            <input
              {...control}
              ref={refs.amount}
              type="text"
              inputMode="decimal"
              autoComplete="off"
              enterKeyHint="next"
              placeholder="0.00"
              value={values.amount}
              onChange={(e) => set('amount')(e.target.value)}
              autoFocus={!onDelete}
              className={controlClasses(Boolean(errors.amount), 'tabular h-14 pl-11 text-2xl font-semibold tracking-tight')}
            />
          </div>
        )}
      </Field>

      <CategoryPicker
        ref={refs.categoryId}
        categories={categories}
        value={values.categoryId}
        onChange={set('categoryId')}
        error={errors.categoryId}
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Date" error={errors.date}>
          {(control) => (
            <input
              {...control}
              ref={refs.date}
              type="date"
              min={EARLIEST_DATE}
              max={today}
              value={values.date}
              onChange={(e) => set('date')(e.target.value)}
              className={controlClasses(Boolean(errors.date), 'h-11')}
            />
          )}
        </Field>

        <Field
          label="Note"
          optional
          error={errors.note}
          hint={values.note.length > NOTE_MAX_LENGTH - 20 ? `${values.note.length}/${NOTE_MAX_LENGTH}` : undefined}
        >
          {(control) => (
            <input
              {...control}
              ref={refs.note}
              type="text"
              autoComplete="off"
              enterKeyHint="done"
              placeholder="e.g. Lunch with team"
              maxLength={NOTE_MAX_LENGTH}
              value={values.note}
              onChange={(e) => set('note')(e.target.value)}
              className={controlClasses(Boolean(errors.note), 'h-11')}
            />
          )}
        </Field>
      </div>

      {confirmingDelete ? (
        <div role="alert" className="rounded-control border border-danger/40 bg-danger-soft p-4">
          <p className="text-sm font-medium text-ink">Delete this expense?</p>
          <p className="mt-0.5 text-sm text-muted">You can undo this for a few seconds afterwards.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="danger" size="sm" onClick={handleDelete} disabled={saving} autoFocus>
              Delete expense
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setConfirmingDelete(false)} disabled={saving}>
              Keep it
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:items-center">
          {onDelete ? (
            <Button
              variant="ghost"
              className="text-danger hover:bg-danger-soft hover:text-danger sm:mr-auto"
              leadingIcon={<Trash2 aria-hidden="true" className="size-4" />}
              onClick={() => setConfirmingDelete(true)}
              disabled={saving}
            >
              Delete
            </Button>
          ) : null}
          <div className="flex flex-col-reverse gap-2 sm:ml-auto sm:flex-row">
            <Button variant="secondary" onClick={onCancel} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving} aria-busy={saving}>
              {saving ? 'Saving…' : submitLabel}
            </Button>
          </div>
        </div>
      )}
    </form>
  )
}
