/**
 * Theme rules, shared by the settings store, the theme hook and (as a
 * hand-written mirror, verified by theme.test.ts) the inline script in
 * index.html that applies the theme before first paint.
 */
export const THEME_PREFERENCES = ['system', 'light', 'dark'] as const
export type ThemePreference = (typeof THEME_PREFERENCES)[number]
export type ResolvedTheme = 'light' | 'dark'

export const DEFAULT_THEME: ThemePreference = 'system'

/** Canvas colours, used for the browser's theme-color (title bar of the installed app). */
export const THEME_CANVAS: Record<ResolvedTheme, string> = { light: '#FAFAF7', dark: '#0F1113' }

export function isThemePreference(value: unknown): value is ThemePreference {
  return typeof value === 'string' && (THEME_PREFERENCES as readonly string[]).includes(value)
}

export function resolveTheme(preference: ThemePreference, systemPrefersDark: boolean): ResolvedTheme {
  if (preference === 'system') return systemPrefersDark ? 'dark' : 'light'
  return preference
}

/** Read the preference from the JSON zustand/persist writes; anything unexpected means "system". */
export function readStoredThemePreference(raw: string | null): ThemePreference {
  if (!raw) return DEFAULT_THEME
  try {
    const theme: unknown = JSON.parse(raw)?.state?.theme
    return isThemePreference(theme) ? theme : DEFAULT_THEME
  } catch {
    return DEFAULT_THEME
  }
}
