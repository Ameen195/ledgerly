import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { DEFAULT_THEME, isThemePreference, type ThemePreference } from '../lib/theme'

export type { ThemePreference } from '../lib/theme'

/**
 * Device-level UI preferences, persisted in localStorage.
 *
 * Theme lives here (not in IndexedDB) because index.html must read it
 * synchronously before first paint. Currency is NOT here: it describes the
 * stored amounts, so it lives in the database's `meta` table.
 */
interface SettingsState {
  theme: ThemePreference
  setTheme: (theme: ThemePreference) => void
}

/** Keep in sync with the inline script in index.html (checked by theme.test.ts). */
export const SETTINGS_STORAGE_KEY = 'ledgerly:settings'

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      theme: DEFAULT_THEME,
      setTheme: (theme) => set({ theme }),
    }),
    {
      name: SETTINGS_STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ theme: state.theme }),
      // Ignore a corrupt or unknown stored value instead of applying it.
      merge: (persisted, current) => {
        const theme = (persisted as { theme?: unknown } | undefined)?.theme
        return { ...current, theme: isThemePreference(theme) ? theme : current.theme }
      },
    },
  ),
)
