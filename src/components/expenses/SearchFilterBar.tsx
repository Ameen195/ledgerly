import { Search, X } from 'lucide-react'
import type { StoredCategory } from '../../hooks/useData'
import { useUiStore } from '../../store/uiStore'
import { controlClasses } from '../ui/formStyles'

/** Search box + category filter. State lives in the UI store so it survives navigation. */
export function SearchFilterBar({ categories }: { categories: StoredCategory[] }) {
  const { query, categoryId } = useUiStore((s) => s.expenseFilters)
  const setQuery = useUiStore((s) => s.setExpenseQuery)
  const setCategory = useUiStore((s) => s.setExpenseCategory)

  return (
    <div role="search" className="flex flex-col gap-2 sm:flex-row">
      <div className="relative flex-1">
        <label htmlFor="expense-search" className="sr-only">
          Search expenses
        </label>
        <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
        <input
          id="expense-search"
          type="search"
          placeholder="Search notes, categories or amounts"
          autoComplete="off"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className={controlClasses(false, 'h-11 pr-10 pl-9 [&::-webkit-search-cancel-button]:hidden')}
        />
        {query ? (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Clear search"
            className="absolute top-1/2 right-1 grid size-9 -translate-y-1/2 place-items-center rounded-control text-muted hover:bg-elevated hover:text-ink"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        ) : null}
      </div>

      <div className="sm:w-52">
        <label htmlFor="expense-category-filter" className="sr-only">
          Filter by category
        </label>
        <select
          id="expense-category-filter"
          value={categoryId ?? ''}
          onChange={(e) => setCategory(e.target.value === '' ? null : Number(e.target.value))}
          className={controlClasses(false, 'h-11 pr-8')}
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}
