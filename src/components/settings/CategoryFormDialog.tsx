import { useId, useState, type FormEvent } from 'react'
import { addCategory, updateCategory } from '../../db/repositories'
import type { StoredCategory } from '../../hooks/useData'
import { CATEGORY_COLOR_NAMES, CATEGORY_COLORS, CATEGORY_ICON_KEYS, CATEGORY_ICON_LABELS, type CategoryIconKey } from '../../lib/categories'
import { categoryColorVars } from '../../lib/categoryColor'
import { suggestCategoryColor } from '../../lib/categoryManagement'
import { cn } from '../../lib/cn'
import { describeWriteError } from '../../lib/dbErrors'
import { CATEGORY_NAME_MAX_LENGTH, validateCategory } from '../../lib/validation'
import { toast } from '../../store/toastStore'
import { CategoryIcon } from '../expenses/CategoryIcon'
import { CATEGORY_ICONS } from '../expenses/categoryIconMap'
import { Button } from '../ui/Button'
import { Dialog } from '../ui/Dialog'
import { Field, FieldGroup } from '../ui/Field'
import { controlClasses } from '../ui/formStyles'

interface Props {
  open: boolean
  /** null = create a new category. */
  category: StoredCategory | null
  categories: StoredCategory[]
  onClose: () => void
}

export function CategoryFormDialog({ open, category, categories, onClose }: Props) {
  return (
    <Dialog open={open} onClose={onClose} title={category ? `Edit ${category.name}` : 'New category'} closeOnBackdrop={false}>
      {/* Keyed so the form starts fresh for each category. */}
      <CategoryForm key={category?.id ?? 'new'} category={category} categories={categories} onDone={onClose} />
    </Dialog>
  )
}

type FieldName = 'name' | 'icon' | 'color'

function CategoryForm({ category, categories, onDone }: { category: StoredCategory | null; categories: StoredCategory[]; onDone: () => void }) {
  const [name, setName] = useState(category?.name ?? '')
  const [icon, setIcon] = useState<CategoryIconKey>(category?.icon ?? 'circle-ellipsis')
  const [color, setColor] = useState(category?.color ?? suggestCategoryColor(categories))
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({})
  const [saving, setSaving] = useState(false)
  const iconGroupId = useId()
  const colorGroupId = useId()
  const isFallback = category?.isFallback ?? false

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const result = validateCategory({ name, icon, color }, { existing: categories, editingId: category?.id })
    if (!result.ok) {
      setErrors(result.errors)
      return
    }
    setSaving(true)
    try {
      if (category) {
        await updateCategory(category.id, result.value)
        toast.success(`“${isFallback ? category.name : result.value.name}” updated.`)
      } else {
        await addCategory(result.value)
        toast.success(`“${result.value.name}” added.`)
      }
      onDone()
    } catch (error) {
      toast.error(describeWriteError(error))
      setSaving(false)
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-5">
      <div className="flex items-center gap-3 rounded-control bg-elevated p-3" aria-hidden="true">
        <CategoryIcon icon={icon} color={color} />
        <span className="truncate text-sm font-medium text-ink">{name.trim() || 'Category name'}</span>
      </div>

      <Field
        label="Name"
        error={errors.name}
        hint={isFallback ? 'This built-in category keeps its name, so expenses from deleted categories always have a home.' : undefined}
      >
        {(control) => (
          <input
            {...control}
            type="text"
            autoComplete="off"
            maxLength={CATEGORY_NAME_MAX_LENGTH}
            autoFocus={!isFallback}
            readOnly={isFallback}
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              setErrors((prev) => ({ ...prev, name: undefined }))
            }}
            className={controlClasses(Boolean(errors.name), cn('h-11', isFallback && 'bg-elevated text-muted'))}
          />
        )}
      </Field>

      <FieldGroup legend="Icon" error={errors.icon} errorId={iconGroupId}>
        <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
          {CATEGORY_ICON_KEYS.map((key) => {
            const Icon = CATEGORY_ICONS[key]
            const checked = icon === key
            return (
              <label
                key={key}
                title={CATEGORY_ICON_LABELS[key]}
                className={cn(
                  'grid aspect-square cursor-pointer place-items-center rounded-control border transition-colors',
                  'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent',
                  checked ? 'border-accent bg-accent-soft text-ink' : 'border-line text-muted hover:border-line-strong hover:text-ink',
                )}
              >
                <input type="radio" name="category-icon" value={key} checked={checked} onChange={() => setIcon(key)} className="sr-only" aria-label={CATEGORY_ICON_LABELS[key]} />
                <Icon aria-hidden="true" className="size-5" />
              </label>
            )
          })}
        </div>
      </FieldGroup>

      <FieldGroup legend="Colour" error={errors.color} errorId={colorGroupId}>
        <div className="flex flex-wrap gap-2">
          {CATEGORY_COLORS.map((hex) => {
            const checked = color.toUpperCase() === hex
            return (
              <label
                key={hex}
                title={CATEGORY_COLOR_NAMES[hex]}
                className={cn(
                  'grid size-10 cursor-pointer place-items-center rounded-full border-2 transition-colors duration-150',
                  'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent',
                  checked ? 'border-ink' : 'border-transparent hover:border-line-strong',
                )}
              >
                <input type="radio" name="category-color" value={hex} checked={checked} onChange={() => setColor(hex)} className="sr-only" aria-label={CATEGORY_COLOR_NAMES[hex]} />
                <span aria-hidden="true" className="category-color size-7 rounded-full bg-(--category)" style={categoryColorVars(hex)} />
              </label>
            )
          })}
        </div>
      </FieldGroup>

      <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onDone} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" disabled={saving} aria-busy={saving}>
          {saving ? 'Saving…' : category ? 'Save changes' : 'Add category'}
        </Button>
      </div>
    </form>
  )
}
