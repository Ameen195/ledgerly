import { describe, expect, it } from 'vitest'
import { CATEGORY_COLORS } from './categories'
import { CATEGORY_SURFACES, categoryColorVars, categoryDisplayColors, contrastRatio, MIN_GRAPHIC_CONTRAST } from './categoryColor'

describe('contrastRatio', () => {
  it('matches the WCAG reference values', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 5)
    expect(contrastRatio('#FFFFFF', '#FFFFFF')).toBe(1)
    expect(contrastRatio('#777777', '#FFFFFF')).toBeCloseTo(4.48, 2)
  })
})

describe('categoryDisplayColors', () => {
  it.each([...CATEGORY_COLORS])('makes %s visible on both card surfaces', (stored) => {
    const { light, dark } = categoryDisplayColors(stored)
    expect(contrastRatio(light, CATEGORY_SURFACES.light)).toBeGreaterThanOrEqual(MIN_GRAPHIC_CONTRAST)
    expect(contrastRatio(dark, CATEGORY_SURFACES.dark)).toBeGreaterThanOrEqual(MIN_GRAPHIC_CONTRAST)
  })

  it('gives every palette colour its own display colour', () => {
    const pairs = CATEGORY_COLORS.map(categoryDisplayColors)
    expect(new Set(pairs.map((p) => p.light)).size).toBe(CATEGORY_COLORS.length)
    expect(new Set(pairs.map((p) => p.dark)).size).toBe(CATEGORY_COLORS.length)
  })

  it('ignores letter case', () => {
    expect(categoryDisplayColors('#e07a5f')).toEqual(categoryDisplayColors('#E07A5F'))
  })

  it.each(['#FFFF00', '#FFFFFF', '#000000', '#101418'])('adjusts imported colour %s until it is visible', (stored) => {
    const { light, dark } = categoryDisplayColors(stored)
    expect(contrastRatio(light, CATEGORY_SURFACES.light)).toBeGreaterThanOrEqual(MIN_GRAPHIC_CONTRAST)
    expect(contrastRatio(dark, CATEGORY_SURFACES.dark)).toBeGreaterThanOrEqual(MIN_GRAPHIC_CONTRAST)
  })

  it('leaves an imported colour alone when it already works', () => {
    expect(categoryDisplayColors('#B3261E').light).toBe('#B3261E')
  })
})

describe('categoryColorVars', () => {
  it('exposes both themes as CSS variables', () => {
    expect(categoryColorVars('#8A94A3')).toEqual({ '--category-light': '#6E7682', '--category-dark': '#8A94A3' })
  })
})
