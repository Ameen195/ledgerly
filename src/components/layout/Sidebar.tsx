import { Plus, ShieldCheck } from 'lucide-react'
import { NavLink } from 'react-router'
import { cn } from '../../lib/cn'
import { useUiStore } from '../../store/uiStore'
import { Button } from '../ui/Button'
import { Brand } from './BrandMark'
import { NAV_ITEMS } from './navItems'

/** Desktop navigation (≥1024px). NavLink sets aria-current="page" on the active link. */
export function Sidebar() {
  const openAddExpense = useUiStore((s) => s.openAddExpense)
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line bg-surface px-4 py-6 lg:flex">
      <div className="px-2">
        <Brand />
      </div>

      <Button
        variant="secondary"
        onClick={openAddExpense}
        className="mt-8 w-full"
        leadingIcon={<Plus aria-hidden="true" className="size-4" strokeWidth={2.25} />}
      >
        Add expense
      </Button>

      <nav aria-label="Main" className="mt-6 flex-1">
        <ul className="space-y-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={end}
                className={({ isActive }) =>
                  cn(
                    'group relative flex h-10 items-center gap-3 rounded-control px-3 text-sm font-medium transition-colors duration-150',
                    isActive ? 'bg-elevated text-ink' : 'text-muted hover:bg-elevated hover:text-ink',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      aria-hidden="true"
                      className={cn(
                        'absolute inset-y-2 left-0 w-0.5 rounded-full bg-accent transition-opacity',
                        isActive ? 'opacity-100' : 'opacity-0',
                      )}
                    />
                    <Icon
                      aria-hidden="true"
                      className={cn('size-[18px]', isActive ? 'text-ink' : 'text-muted group-hover:text-ink')}
                      strokeWidth={1.75}
                    />
                    {label}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <p className="flex items-start gap-2 px-2 text-xs leading-relaxed text-muted">
        <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
        Your data stays on this device. No account, no cloud.
      </p>
    </aside>
  )
}
