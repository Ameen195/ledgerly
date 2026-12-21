import { Monitor, Moon, Sun } from 'lucide-react'
import { cn } from '../../lib/cn'
import type { ThemePreference } from '../../lib/theme'
import { useSettingsStore } from '../../store/settingsStore'
import { Card, CardHeader } from '../ui/Card'

const OPTIONS = [
  { value: 'system', label: 'System', description: 'Match this device', Icon: Monitor },
  { value: 'light', label: 'Light', description: 'Always light', Icon: Sun },
  { value: 'dark', label: 'Dark', description: 'Always dark', Icon: Moon },
] as const satisfies readonly { value: ThemePreference; label: string; description: string; Icon: unknown }[]

/** Theme choice. Saved on this device and applied before the page paints (no flash). */
export function ThemeSettings() {
  const theme = useSettingsStore((s) => s.theme)
  const setTheme = useSettingsStore((s) => s.setTheme)

  return (
    <Card as="section" aria-labelledby="appearance-title">
      <CardHeader id="appearance-title" title="Appearance" description="Saved on this device." />
      <fieldset>
        <legend className="sr-only">Theme</legend>
        <div className="grid grid-cols-3 gap-2">
          {OPTIONS.map(({ value, label, description, Icon }) => (
            <label
              key={value}
              className={cn(
                'flex cursor-pointer flex-col items-center gap-1.5 rounded-control border px-2 py-3 text-center transition-colors',
                'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent',
                theme === value ? 'border-accent bg-accent-soft text-ink' : 'border-line text-muted hover:border-line-strong hover:text-ink',
              )}
            >
              <input type="radio" name="theme" value={value} checked={theme === value} onChange={() => setTheme(value)} className="sr-only" />
              <Icon aria-hidden="true" className="size-5" />
              <span className="text-sm font-medium">{label}</span>
              <span className="hidden text-xs text-muted sm:block">{description}</span>
            </label>
          ))}
        </div>
      </fieldset>
    </Card>
  )
}
