import { Lock, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { StoredCategory } from '../../hooks/useData'
import { CategoryIcon } from '../expenses/CategoryIcon'
import { Button } from '../ui/Button'
import { Card, CardHeader } from '../ui/Card'
import { CategoryFormDialog } from './CategoryFormDialog'
import { DeleteCategoryDialog } from './DeleteCategoryDialog'

type Editing = { mode: 'add' } | { mode: 'edit'; category: StoredCategory } | null

/** Categories with usage counts. Data comes from the page (useCategories + useCategoryUsage). */
export function CategoryManager({ categories, usage }: { categories: StoredCategory[]; usage: Map<number, number> }) {
  const [editing, setEditing] = useState<Editing>(null)
  const [deleting, setDeleting] = useState<StoredCategory | null>(null)

  return (
    <Card as="section" aria-labelledby="categories-title">
      <CardHeader
        id="categories-title"
        title="Categories"
        description="Name, icon and colour. Deleting a category moves its expenses to a category you choose."
        action={
          <Button size="sm" variant="secondary" onClick={() => setEditing({ mode: 'add' })} leadingIcon={<Plus aria-hidden="true" className="size-4" />}>
            Add
          </Button>
        }
      />

      <ul className="-mx-1 divide-y divide-line">
        {categories.map((category) => {
          const count = usage.get(category.id) ?? 0
          return (
            <li key={category.id} className="flex items-center gap-3 px-1 py-2.5">
              <CategoryIcon icon={category.icon} color={category.color} />
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 truncate text-sm font-medium text-ink">
                  {category.name}
                  {category.isFallback ? <Lock aria-label="Built in" className="size-3.5 text-muted" /> : null}
                </p>
                <p className="text-xs text-muted">
                  {count === 0 ? 'No expenses' : `${count.toLocaleString('en-IN')} ${count === 1 ? 'expense' : 'expenses'}`}
                  {category.isFallback ? ' · collects expenses from deleted categories' : ''}
                </p>
              </div>
              <Button size="sm" variant="ghost" className="pointer-coarse:min-w-11" aria-label={`Edit ${category.name}`} onClick={() => setEditing({ mode: 'edit', category })}>
                <Pencil aria-hidden="true" className="size-4" />
              </Button>
              {category.isFallback ? (
                // Keeps the row aligned; the fallback cannot be deleted (explained above).
                <span className="w-10 shrink-0 pointer-coarse:w-11" aria-hidden="true" />
              ) : (
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label={`Delete ${category.name}`}
                  className="text-muted hover:bg-danger-soft hover:text-danger pointer-coarse:min-w-11"
                  onClick={() => setDeleting(category)}
                >
                  <Trash2 aria-hidden="true" className="size-4" />
                </Button>
              )}
            </li>
          )
        })}
      </ul>

      <CategoryFormDialog
        open={editing !== null}
        category={editing?.mode === 'edit' ? editing.category : null}
        categories={categories}
        onClose={() => setEditing(null)}
      />
      {deleting ? (
        <DeleteCategoryDialog category={deleting} categories={categories} expenseCount={usage.get(deleting.id) ?? 0} onClose={() => setDeleting(null)} />
      ) : null}
    </Card>
  )
}
