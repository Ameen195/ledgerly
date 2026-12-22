import { useSyncExternalStore } from 'react'

/**
 * SVG chart props need real colour values, so we read our CSS design tokens
 * and re-read them whenever the `.dark` class on <html> changes.
 */
export interface ThemeColors {
  /** Which theme these colours belong to. */
  theme: 'light' | 'dark'
  accent: string
  accentSoft: string
  ink: string
  muted: string
  line: string
  surface: string
  elevated: string
  chartBar: string
}

function read(): ThemeColors {
  const style = getComputedStyle(document.documentElement)
  const v = (name: string) => style.getPropertyValue(name).trim()
  return {
    theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light',
    accent: v('--accent'),
    accentSoft: v('--accent-soft'),
    ink: v('--ink'),
    muted: v('--muted'),
    line: v('--line'),
    surface: v('--surface'),
    elevated: v('--elevated'),
    chartBar: v('--chart-bar'),
  }
}

let cached: ThemeColors | null = null
let cachedClass: string | null = null

function getSnapshot(): ThemeColors {
  const current = document.documentElement.className
  if (!cached || cachedClass !== current) {
    cached = read()
    cachedClass = current
  }
  return cached
}

function subscribe(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  return () => observer.disconnect()
}

export function useThemeColors(): ThemeColors {
  return useSyncExternalStore(subscribe, getSnapshot)
}
