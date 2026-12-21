import { Plus } from 'lucide-react'
import { NavLink } from 'react-router'
import { cn } from '../../lib/cn'
import { useUiStore } from '../../store/uiStore'
import { NAV_ITEMS, type NavItem } from './navItems'

/**
 * Mobile navigation (<1024px), pinned to the bottom and clear of the home
 * indicator, with the primary "Add expense" action in the thumb-friendly centre.
 */
export function BottomNav() {
  const openAddExpense = useUiStore((s) => s.openAddExpense)
  const left = NAV_ITEMS.slice(0, 2)
  const right = NAV_ITEMS.slice(2)

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm lg:hidden"
    >
      <ul className="mx-auto grid h-16 max-w-md grid-cols-5">
        {left.map((item) => (
          <BottomNavLink key={item.to} item={item} />
        ))}
        <li className="flex items-center justify-center">
          <button
            type="button"
            onClick={openAddExpense}
            aria-label="Add expense"
            className="-mt-5 grid size-14 place-items-center rounded-full bg-accent text-on-accent shadow-overlay ring-4 ring-canvas transition-transform duration-150 active:scale-95"
          >
            <Plus aria-hidden="true" className="size-6" strokeWidth={2.25} />
          </button>
        </li>
        {right.map((item) => (
          <BottomNavLink key={item.to} item={item} />
        ))}
      </ul>
    </nav>
  )
}

function BottomNavLink({ item: { to, label, icon: Icon, end } }: { item: NavItem }) {
  return (
    <li className="flex">
      <NavLink
        to={to}
        end={end}
        className={({ isActive }) =>
          cn(
            'flex flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors',
            isActive ? 'text-ink' : 'text-muted hover:text-ink',
          )
        }
      >
        {({ isActive }) => (
          <>
            <Icon aria-hidden="true" className={cn('size-5', isActive && 'text-accent')} strokeWidth={isActive ? 2 : 1.75} />
            {label}
          </>
        )}
      </NavLink>
    </li>
  )
}
