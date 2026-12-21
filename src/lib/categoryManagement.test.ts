import { describe, expect, it } from 'vitest'
import { CATEGORY_COLORS } from './categories'
import { canDeleteCategory, reassignmentTargets, suggestCategoryColor } from './categoryManagement'

const cat = (id: number, name: string, isFallback = false, color = '#000000') => ({ id, name, isFallback, color })

describe('canDeleteCategory', () => {
  it('allows normal categories and protects the fallback', () => {
    expect(canDeleteCategory(cat(1, 'Food'))).toEqual({ ok: true })
    const result = canDeleteCategory(cat(8, 'Other', true))
    expect(result.ok).toBe(false)
  })
})

describe('reassignmentTargets', () => {
  it('excludes the category being deleted and puts the fallback first, then A–Z', () => {
    const list = [cat(1, 'Transport'), cat(2, 'Bills'), cat(8, 'Other', true), cat(3, 'Food')]
    expect(reassignmentTargets(list, 3).map((c) => c.name)).toEqual(['Other', 'Bills', 'Transport'])
  })

  it('does not mutate the input', () => {
    const list = [cat(2, 'B'), cat(1, 'A')]
    reassignmentTargets(list, 99)
    expect(list.map((c) => c.id)).toEqual([2, 1])
  })
})

describe('suggestCategoryColor', () => {
  it('picks the least-used palette colour, case-insensitively', () => {
    expect(suggestCategoryColor([])).toBe(CATEGORY_COLORS[0])
    const used = CATEGORY_COLORS.filter((_, i) => i !== 4).map((color) => ({ color: color.toLowerCase() }))
    expect(suggestCategoryColor(used)).toBe(CATEGORY_COLORS[4])
  })

  it('ignores colours outside the palette', () => {
    expect(suggestCategoryColor([{ color: '#123456' }])).toBe(CATEGORY_COLORS[0])
  })
})
