import { useEffect } from 'react'
import { resolveTheme, THEME_CANVAS } from '../lib/theme'
import { SETTINGS_STORAGE_KEY, useSettingsStore } from '../store/settingsStore'

const DARK_QUERY = '(prefers-color-scheme: dark)'

/**
 * Keeps the `.dark` class on <html> in sync with the user's preference,
 * follows the OS setting live when the preference is "system", and picks up
 * a theme changed in another tab.
 */
export function useApplyTheme(): void {
  const theme = useSettingsStore((s) => s.theme)

  useEffect(() => {
    const media = window.matchMedia(DARK_QUERY)

    const apply = () => {
      const resolved = resolveTheme(theme, media.matches)
      const root = document.documentElement
      root.classList.toggle('dark', resolved === 'dark')
      root.style.colorScheme = resolved
      // Browser UI / installed-app title bar colour follows the chosen theme,
      // even when it differs from the OS setting.
      document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => meta.setAttribute('content', THEME_CANVAS[resolved]))
    }

    apply()
    if (theme !== 'system') return
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [theme])

  // Another tab changed the theme: reload it from localStorage.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === SETTINGS_STORAGE_KEY) void useSettingsStore.persist.rehydrate()
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])
}
