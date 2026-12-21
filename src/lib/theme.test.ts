import indexHtml from '../../index.html?raw'
import { describe, expect, it } from 'vitest'
import { isThemePreference, readStoredThemePreference, resolveTheme, THEME_CANVAS, type ThemePreference } from './theme'

const stored = (theme: unknown) => JSON.stringify({ state: { theme }, version: 0 })

describe('resolveTheme', () => {
  it('uses the explicit choice, or follows the system', () => {
    expect(resolveTheme('dark', false)).toBe('dark')
    expect(resolveTheme('light', true)).toBe('light')
    expect(resolveTheme('system', true)).toBe('dark')
    expect(resolveTheme('system', false)).toBe('light')
  })
})

describe('readStoredThemePreference', () => {
  it('reads what zustand/persist writes', () => {
    expect(readStoredThemePreference(stored('dark'))).toBe('dark')
    expect(readStoredThemePreference(stored('light'))).toBe('light')
  })

  it('falls back to "system" for missing, corrupt or unknown values', () => {
    expect(readStoredThemePreference(null)).toBe('system')
    expect(readStoredThemePreference('{broken')).toBe('system')
    expect(readStoredThemePreference(stored('purple'))).toBe('system')
    expect(readStoredThemePreference('{"state":null}')).toBe('system')
  })

  it('validates preference values', () => {
    expect(isThemePreference('dark')).toBe(true)
    expect(isThemePreference('Dark')).toBe(false)
  })
})

/**
 * The inline script in index.html runs before the app's JavaScript (so the
 * page never flashes the wrong theme). It can't import theme.ts, so this test
 * runs the REAL script against fakes and checks it agrees with theme.ts.
 */
describe('index.html pre-paint theme script', () => {
  const html = indexHtml
  const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).find((s) => s?.includes('ledgerly:settings'))

  function runScript(raw: string | null, systemDark: boolean) {
    const classes = new Set<string>()
    const metas = [{ content: '' }, { content: '' }]
    const documentFake = {
      documentElement: {
        classList: { toggle: (name: string, on: boolean) => (on ? classes.add(name) : classes.delete(name)) },
        style: { colorScheme: '' },
      },
      querySelectorAll: () => metas.map((m) => ({ setAttribute: (_: string, v: string) => (m.content = v) })),
    }
    const localStorageFake = { getItem: (key: string) => (key === 'ledgerly:settings' ? raw : null) }
    const windowFake = { matchMedia: (q: string) => ({ matches: q.includes('dark') && systemDark }) }
    new Function('localStorage', 'window', 'document', script!)(localStorageFake, windowFake, documentFake)
    return { dark: classes.has('dark'), colorScheme: documentFake.documentElement.style.colorScheme, metas: metas.map((m) => m.content) }
  }

  it('exists', () => {
    expect(script).toBeTruthy()
  })

  const cases: [string | null, boolean][] = [
    [stored('dark'), false],
    [stored('light'), true],
    [stored('system'), true],
    [stored('system'), false],
    [null, true],
    [null, false],
    ['{broken', true],
    [stored('purple'), false],
    [stored('purple'), true],
  ]
  it.each(cases)('agrees with theme.ts for %s (system dark: %s)', (raw, systemDark) => {
    const expected = resolveTheme(readStoredThemePreference(raw) as ThemePreference, systemDark)
    const result = runScript(raw, systemDark)
    expect(result.dark).toBe(expected === 'dark')
    expect(result.colorScheme).toBe(expected)
    expect(result.metas).toEqual([THEME_CANVAS[expected], THEME_CANVAS[expected]])
  })
})
