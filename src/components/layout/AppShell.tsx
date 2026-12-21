import { useEffect, useRef } from 'react'
import { Outlet, ScrollRestoration, useLocation, useSearchParams } from 'react-router'
import { useApplyTheme } from '../../hooks/useApplyTheme'
import { useUiStore } from '../../store/uiStore'
import { BudgetDialog } from '../budget/BudgetDialog'
import { ExpenseDialog } from '../expenses/ExpenseDialog'
import { OfflineBanner } from '../system/OfflineBanner'
import { ToastViewport } from '../system/ToastViewport'
import { UpdatePrompt } from '../system/UpdatePrompt'
import { Brand } from './BrandMark'
import { BottomNav } from './BottomNav'
import { Sidebar } from './Sidebar'

/**
 * The persistent app frame: skip link, navigation, and the <main> region
 * where pages render through <Outlet />.
 */
export function AppShell() {
  useApplyTheme()
  const mainRef = useRef<HTMLElement>(null)
  const { pathname } = useLocation()
  const previousPath = useRef(pathname)

  // On client-side navigation, move focus to <main> so screen readers
  // announce the new page (browsers do this for full page loads, SPAs must do it themselves).
  // Comparing paths (not a "first render" flag) keeps this correct under StrictMode,
  // which runs effects twice on mount in development.
  useEffect(() => {
    if (previousPath.current === pathname) return
    previousPath.current = pathname
    mainRef.current?.focus({ preventScroll: true })
  }, [pathname])

  // Home-screen shortcut "Add expense" opens /?action=add-expense (see the manifest).
  const [searchParams, setSearchParams] = useSearchParams()
  const openAddExpense = useUiStore((s) => s.openAddExpense)
  useEffect(() => {
    if (searchParams.get('action') !== 'add-expense') return
    openAddExpense()
    setSearchParams({}, { replace: true })
  }, [searchParams, setSearchParams, openAddExpense])

  return (
    <div className="min-h-dvh lg:pl-64">
      <a
        href="#main"
        className="sr-only z-50 rounded-control bg-accent px-4 py-2 text-sm font-medium text-on-accent focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>

      <Sidebar />

      <header className="sticky top-0 z-20 flex h-14 items-center border-b border-line bg-canvas/90 px-4 backdrop-blur-sm sm:px-6 lg:hidden">
        <Brand />
      </header>

      <main
        id="main"
        ref={mainRef}
        tabIndex={-1}
        className="mx-auto w-full max-w-6xl px-4 pt-5 pb-28 outline-none sm:px-6 lg:px-10 lg:pt-10 lg:pb-16"
      >
        <OfflineBanner />
        <Outlet />
      </main>

      <BottomNav />
      <ExpenseDialog />
      <BudgetDialog />
      <ToastViewport />
      <UpdatePrompt />
      <ScrollRestoration />
    </div>
  )
}
