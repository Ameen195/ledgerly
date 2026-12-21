import { RefreshCw } from 'lucide-react'
import { useEffect } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { toast } from '../../store/toastStore'
import { Button } from '../ui/Button'

const UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000 // hourly

/**
 * Registers the service worker and handles its lifecycle:
 *  - first install: "Ready to work offline" (the app shell is now cached)
 *  - new version waiting: a persistent prompt; reloading activates it
 * Nothing updates silently, so no one loses a half-filled form.
 */
export function UpdatePrompt() {
  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return
      // Long-lived tabs and installed apps should still notice new deploys.
      window.setInterval(() => {
        if (navigator.onLine) void registration.update()
      }, UPDATE_CHECK_INTERVAL_MS)
    },
    onRegisterError(error) {
      console.error('Service worker registration failed', error)
    },
  })

  useEffect(() => {
    if (!offlineReady) return
    toast.success('Ready to work offline.')
    setOfflineReady(false)
  }, [offlineReady, setOfflineReady])

  if (!needRefresh) return null

  return (
    <div
      role="alertdialog"
      aria-labelledby="update-title"
      aria-describedby="update-description"
      className="toast-in fixed inset-x-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-50 mx-auto max-w-sm rounded-card border border-line bg-surface p-4 shadow-overlay lg:inset-x-auto lg:right-6 lg:bottom-6"
    >
      <div className="flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
          <RefreshCw aria-hidden="true" className="size-4" />
        </span>
        <div className="min-w-0">
          <p id="update-title" className="text-sm font-semibold text-ink">
            Update available
          </p>
          <p id="update-description" className="mt-0.5 text-sm text-muted">
            A new version of Ledgerly is ready. Reload to use it; your data stays as it is.
          </p>
          <div className="mt-3 flex gap-2">
            <Button size="sm" onClick={() => void updateServiceWorker(true)}>
              Reload
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setNeedRefresh(false)}>
              Later
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
