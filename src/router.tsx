import { createBrowserRouter } from 'react-router'
import { AppShell } from './components/layout/AppShell'
import { PageLoader } from './components/ui/Spinner'
import DashboardPage from './pages/DashboardPage'
import NotFoundPage from './pages/NotFoundPage'
import RouteErrorPage from './pages/RouteErrorPage'

/**
 * The Dashboard is the landing page, so it ships in the main bundle. Every
 * other page loads on demand (its own chunk) to keep the first load small.
 * The service worker precaches all chunks, so every page still opens offline.
 */
export const router = createBrowserRouter([
  {
    path: '/',
    Component: AppShell,
    ErrorBoundary: RouteErrorPage,
    HydrateFallback: () => <PageLoader />,
    children: [
      { index: true, Component: DashboardPage },
      {
        path: 'expenses',
        lazy: async () => ({ Component: (await import('./pages/ExpensesPage')).default }),
      },
      {
        path: 'insights',
        lazy: async () => ({ Component: (await import('./pages/InsightsPage')).default }),
      },
      {
        path: 'settings',
        lazy: async () => ({ Component: (await import('./pages/SettingsPage')).default }),
      },
      { path: '*', Component: NotFoundPage },
    ],
  },
])
