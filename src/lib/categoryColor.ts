import type { CSSProperties } from 'react'
import { CATEGORY_COLORS } from './categories'

/**
 * Category colours as drawn on screen. The database keeps the colour the user
 * picked (one of CATEGORY_COLORS, or any hex from an import); these are display
 * versions of it, tuned per theme, so stored data never has to change.
 *
 * Each set was checked pair by pair: at least 3:1 against the card surface, and
 * far enough apart to tell from every other colour, including with red-green
 * colour blindness (the stored palette fails both). Colour still never carries
 * meaning alone: a category's name or icon is always next to it.
 */
type ThemePair = { light: string; dark: string }

const DISPLAY_COLORS: Record<(typeof CATEGORY_COLORS)[number], ThemePair> = {
  '#E07A5F': { light: '#CE3511', dark: '#E47C5D' }, // coral
  '#5B8DEF': { light: '#285998', dark: '#7FB8FB' }, // blue
  '#9B7BD8': { light: '#823ED0', dark: '#BC73F1' }, // violet
  '#E39B3B': { light: '#CB812B', dark: '#F8A804' }, // orange
  '#D96C9A': { light: '#A10F69', dark: '#D93C73' }, // rose
  '#6C72D9': { light: '#7078FC', dark: '#5F5FE0' }, // indigo
  '#3FA796': { light: '#05A585', dark: '#32CCB5' }, // teal
  '#6BAF5B': { light: '#247D3B', dark: '#56A101' }, // green
  '#4FA8C9': { light: '#0E99CF', dark: '#0074A1' }, // sky
  '#8A94A3': { light: '#6E7682', dark: '#8A94A3' }, // slate
}

/** Card surfaces from index.css (--surface), the background colours are checked against. */
export const CATEGORY_SURFACES: ThemePair = { light: '#FFFFFF', dark: '#16191D' }

/** WCAG 1.4.11: graphics need at least 3:1 against what they sit on. */
export const MIN_GRAPHIC_CONTRAST = 3

/** Used when an expense's category can't be found. */
export const UNKNOWN_CATEGORY_COLOR = '#8A94A3'

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))

function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = channels(hex).map((v) => {
    const c = v / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG contrast ratio between two "#rrggbb" colours, 1..21. */
export function contrastRatio(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)]
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

/** Move a colour towards black or white until it is visible enough on `surface`. */
function ensureContrast(hex: string, surface: string, target: 0 | 255): string {
  for (let amount = 0; amount <= 1; amount += 0.05) {
    const mixed = channels(hex).map((v) => Math.round(v + (target - v) * amount))
    const candidate = `#${mixed.map((v) => v.toString(16).padStart(2, '0')).join('')}`.toUpperCase()
    if (contrastRatio(candidate, surface) >= MIN_GRAPHIC_CONTRAST) return candidate
  }
  return target === 0 ? '#000000' : '#FFFFFF'
}

const cache = new Map<string, ThemePair>()

/** The light and dark display colours for a stored category colour. */
export function categoryDisplayColors(stored: string): ThemePair {
  const key = stored.toUpperCase()
  let pair = cache.get(key)
  if (!pair) {
    pair = (DISPLAY_COLORS as Record<string, ThemePair | undefined>)[key] ?? {
      light: ensureContrast(key, CATEGORY_SURFACES.light, 0),
      dark: ensureContrast(key, CATEGORY_SURFACES.dark, 255),
    }
    cache.set(key, pair)
  }
  return pair
}

/**
 * Inline variables for an element with the `category-color` class, which then
 * exposes the right one for the current theme as `var(--category)` (index.css).
 */
export function categoryColorVars(stored: string): CSSProperties {
  const { light, dark } = categoryDisplayColors(stored)
  return { '--category-light': light, '--category-dark': dark } as CSSProperties
}
