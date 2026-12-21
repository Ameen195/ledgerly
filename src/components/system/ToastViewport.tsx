import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { cn } from '../../lib/cn'
import { useToastStore, type Toast } from '../../store/toastStore'

const icons = { success: CircleCheck, error: CircleAlert, warning: TriangleAlert, info: Info }
const iconColors = { success: 'text-success', error: 'text-danger', warning: 'text-warning', info: 'text-accent' }

/**
 * One always-present polite live region, so screen readers announce new
 * toasts; error toasts use role="alert" to be announced immediately.
 * Sits above the bottom nav on phones, bottom-right on desktop.
 */
export function ToastViewport() {
  const toasts = useToastStore((s) => s.toasts)

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-50 flex flex-col items-center gap-2 px-4 lg:bottom-6 lg:left-auto lg:right-6 lg:items-end"
    >
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} />
      ))}
    </div>
  )
}

function ToastItem({ toast }: { toast: Toast }) {
  const dismiss = useToastStore((s) => s.dismiss)
  const [paused, setPaused] = useState(false)
  const remaining = useRef(toast.duration)

  // Auto-dismiss, pausing while hovered or focused so people can read and act.
  useEffect(() => {
    if (paused) return
    const started = Date.now()
    const timer = window.setTimeout(() => dismiss(toast.id), remaining.current)
    return () => {
      window.clearTimeout(timer)
      remaining.current -= Date.now() - started
    }
  }, [paused, dismiss, toast.id])

  const Icon = icons[toast.tone]

  return (
    <div
      role={toast.tone === 'error' || toast.tone === 'warning' ? 'alert' : undefined}
      className="toast-in pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-card border border-line bg-surface py-2.5 pr-2 pl-3.5 text-sm text-ink shadow-overlay"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <Icon aria-hidden="true" className={cn('size-[18px] shrink-0', iconColors[toast.tone])} />
      <p className="min-w-0 flex-1 py-1">{toast.message}</p>
      {toast.action ? (
        <button
          type="button"
          className="h-9 shrink-0 rounded-control px-3 font-semibold text-accent transition-colors hover:bg-elevated"
          onClick={() => {
            toast.action?.onAction()
            dismiss(toast.id)
          }}
        >
          {toast.action.label}
        </button>
      ) : null}
      <button
        type="button"
        onClick={() => dismiss(toast.id)}
        className="grid size-9 shrink-0 place-items-center rounded-control text-muted transition-colors hover:bg-elevated hover:text-ink"
        aria-label="Dismiss notification"
      >
        <X aria-hidden="true" className="size-4" />
      </button>
    </div>
  )
}
