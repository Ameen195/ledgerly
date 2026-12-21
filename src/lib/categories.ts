/**
 * Category constants: the allowed icons, the colour palette and the
 * categories seeded on first run. Pure data, no database or React here.
 */

/** Icons are stored as keys (not components) so they survive export/import. */
export const CATEGORY_ICON_KEYS = [
  'utensils',
  'car',
  'shopping-bag',
  'receipt',
  'heart-pulse',
  'clapperboard',
  'plane',
  'circle-ellipsis',
  'house',
  'graduation-cap',
  'gift',
  'coffee',
  'fuel',
  'smartphone',
  'paw-print',
  'dumbbell',
  'baby',
  'briefcase',
  'wifi',
  'shirt',
] as const

export type CategoryIconKey = (typeof CATEGORY_ICON_KEYS)[number]

export function isCategoryIconKey(value: unknown): value is CategoryIconKey {
  return typeof value === 'string' && (CATEGORY_ICON_KEYS as readonly string[]).includes(value)
}

/** Muted, mid-tone colours that read well on both the light and dark theme. */
export const CATEGORY_COLORS = [
  '#E07A5F', // coral
  '#5B8DEF', // blue
  '#9B7BD8', // violet
  '#E39B3B', // orange
  '#D96C9A', // rose
  '#6C72D9', // indigo
  '#3FA796', // teal
  '#6BAF5B', // green
  '#4FA8C9', // sky
  '#8A94A3', // slate
] as const

export function isHexColor(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)
}

export const FALLBACK_CATEGORY_NAME = 'Other'

export interface CategorySeed {
  name: string
  icon: CategoryIconKey
  color: string
  isFallback: boolean
}

export const DEFAULT_CATEGORIES: readonly CategorySeed[] = [
  { name: 'Food', icon: 'utensils', color: '#E07A5F', isFallback: false },
  { name: 'Transport', icon: 'car', color: '#5B8DEF', isFallback: false },
  { name: 'Shopping', icon: 'shopping-bag', color: '#9B7BD8', isFallback: false },
  { name: 'Bills', icon: 'receipt', color: '#E39B3B', isFallback: false },
  { name: 'Health', icon: 'heart-pulse', color: '#D96C9A', isFallback: false },
  { name: 'Entertainment', icon: 'clapperboard', color: '#6C72D9', isFallback: false },
  { name: 'Travel', icon: 'plane', color: '#3FA796', isFallback: false },
  { name: FALLBACK_CATEGORY_NAME, icon: 'circle-ellipsis', color: '#8A94A3', isFallback: true },
]

/** Case- and space-insensitive key used to match category names (e.g. on import). */
export function normalizeCategoryName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLocaleLowerCase()
}

/** Spoken names for the icon picker (screen readers announce these). */
export const CATEGORY_ICON_LABELS: Record<CategoryIconKey, string> = {
  utensils: 'Food',
  car: 'Car',
  'shopping-bag': 'Shopping bag',
  receipt: 'Receipt',
  'heart-pulse': 'Health',
  clapperboard: 'Film',
  plane: 'Plane',
  'circle-ellipsis': 'Other',
  house: 'House',
  'graduation-cap': 'Education',
  gift: 'Gift',
  coffee: 'Coffee',
  fuel: 'Fuel',
  smartphone: 'Phone',
  'paw-print': 'Pets',
  dumbbell: 'Fitness',
  baby: 'Baby',
  briefcase: 'Work',
  wifi: 'Internet',
  shirt: 'Clothing',
}

/** Spoken names for the colour picker, in palette order. */
export const CATEGORY_COLOR_NAMES: Record<(typeof CATEGORY_COLORS)[number], string> = {
  '#E07A5F': 'Coral',
  '#5B8DEF': 'Blue',
  '#9B7BD8': 'Violet',
  '#E39B3B': 'Orange',
  '#D96C9A': 'Rose',
  '#6C72D9': 'Indigo',
  '#3FA796': 'Teal',
  '#6BAF5B': 'Green',
  '#4FA8C9': 'Sky',
  '#8A94A3': 'Slate',
}
