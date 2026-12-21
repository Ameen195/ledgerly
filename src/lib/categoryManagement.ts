import { CATEGORY_COLORS } from './categories'

/**
 * Rules for managing categories in Settings. Pure; the database side is
 * deleteCategory() in src/db/repositories.ts.
 */

interface CategoryLike {
  id: number
  name: string
  color: string
  isFallback: boolean
}

export type DeleteCheck = { ok: true } | { ok: false; reason: string }

export function canDeleteCategory(category: Pick<CategoryLike, 'name' | 'isFallback'>): DeleteCheck {
  if (category.isFallback) {
    return { ok: false, reason: `“${category.name}” can’t be deleted: it’s where expenses go when their category is removed.` }
  }
  return { ok: true }
}

/**
 * Where a deleted category's expenses can move: every other category,
 * with the fallback ("Other") first as the default, then alphabetical.
 */
export function reassignmentTargets<T extends CategoryLike>(categories: readonly T[], deletingId: number): T[] {
  return categories
    .filter((c) => c.id !== deletingId)
    .sort((a, b) => Number(b.isFallback) - Number(a.isFallback) || a.name.localeCompare(b.name))
}

/** A colour for a new category: the palette colour used least so far (first one on ties). */
export function suggestCategoryColor(existing: readonly Pick<CategoryLike, 'color'>[]): string {
  const uses = new Map<string, number>(CATEGORY_COLORS.map((c) => [c, 0]))
  for (const { color } of existing) {
    const key = color.toUpperCase()
    if (uses.has(key)) uses.set(key, (uses.get(key) ?? 0) + 1)
  }
  let best: string = CATEGORY_COLORS[0]
  for (const color of CATEGORY_COLORS) if ((uses.get(color) ?? 0) < (uses.get(best) ?? 0)) best = color
  return best
}
