import { forwardRef, useId } from 'react'
import type { StoredCategory } from '../../hooks/useData'
import { cn } from '../../lib/cn'
import { FieldGroup } from '../ui/Field'
import { CategoryIcon } from './CategoryIcon'

interface CategoryPickerProps {
  categories: StoredCategory[]
  value: string
  onChange: (categoryId: string) => void
  error?: string
}

/**
 * Native radio inputs, visually styled as tiles. Arrow keys move between
 * options and screen readers announce "radio, 3 of 8", with no extra JS.
 * The forwarded ref points at the first radio (to focus it on a validation error).
 */
export const CategoryPicker = forwardRef<HTMLInputElement, CategoryPickerProps>(function CategoryPicker(
  { categories, value, onChange, error },
  firstRadioRef,
) {
  const name = useId()
  const errorId = `${name}-error`

  return (
    <FieldGroup legend="Category" error={error} errorId={errorId}>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {categories.map((category, index) => {
          const id = String(category.id)
          const checked = value === id
          return (
            <label
              key={category.id}
              className={cn(
                'relative flex cursor-pointer flex-col items-center gap-1.5 rounded-control border px-1 py-2.5 text-center text-xs font-medium transition-colors duration-150',
                'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent',
                checked ? 'border-accent bg-accent-soft text-ink' : 'border-line text-muted hover:border-line-strong hover:text-ink',
              )}
            >
              <input
                ref={index === 0 ? firstRadioRef : undefined}
                type="radio"
                name={name}
                value={id}
                checked={checked}
                onChange={() => onChange(id)}
                aria-invalid={Boolean(error) || undefined}
                className="sr-only"
              />
              <CategoryIcon icon={category.icon} color={category.color} size="sm" />
              <span className="w-full truncate">{category.name}</span>
            </label>
          )
        })}
      </div>
    </FieldGroup>
  )
})
