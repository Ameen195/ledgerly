import { X } from 'lucide-react'
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { cn } from '../../lib/cn'

interface DialogProps {
  open: boolean
  onClose: () => void
  title: string
  description?: ReactNode
  children: ReactNode
  /** Close when the dimmed backdrop is clicked. Off for forms to avoid losing input. */
  closeOnBackdrop?: boolean
  size?: 'sm' | 'md' | 'lg'
  /** "alertdialog" for confirmations that need a decision. */
  role?: 'dialog' | 'alertdialog'
}

/**
 * Modal built on the native <dialog> element. `showModal()` gives us, for
 * free: focus moved into the dialog, focus trapped inside, Escape to close,
 * the rest of the page made inert, and focus returned to the opener on close.
 * On phones it docks to the bottom like a sheet.
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  closeOnBackdrop = true,
  size = 'md',
  role = 'dialog',
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const descriptionId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    else if (!open && dialog.open) dialog.close()
  }, [open])

  // Safety net: close the native dialog if this component unmounts while open.
  useEffect(() => {
    const dialog = ref.current
    return () => dialog?.close()
  }, [])

  return (
    <dialog
      ref={ref}
      role={role === 'alertdialog' ? 'alertdialog' : undefined}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onClose={() => {
        // The native "close" event is async. Ignore a stale one that arrives
        // after the dialog was re-opened (e.g. React StrictMode re-running
        // effects when a dialog mounts already open).
        if (ref.current?.open) return
        onClose()
      }}
      onCancel={(e) => {
        // Escape: let React state drive closing so the two never disagree.
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (closeOnBackdrop && e.target === e.currentTarget) onClose()
      }}
      className={cn(
        'app-dialog m-0 mt-auto w-full max-w-none overflow-visible bg-transparent p-0 text-ink',
        'sm:m-auto sm:w-[calc(100%-2rem)]',
        size === 'sm' && 'sm:max-w-sm',
        size === 'md' && 'sm:max-w-lg',
        size === 'lg' && 'sm:max-w-2xl',
      )}
    >
      {open ? (
        <div className="max-h-[92dvh] overflow-y-auto rounded-t-2xl border border-line bg-surface shadow-overlay sm:rounded-card">
          <div className="flex items-start justify-between gap-4 px-5 pt-5 sm:px-6 sm:pt-6">
            <div className="min-w-0">
              <h2 id={titleId} className="text-lg font-semibold tracking-tight">
                {title}
              </h2>
              {description ? (
                <div id={descriptionId} className="mt-1 text-sm text-muted">
                  {description}
                </div>
              ) : null}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="-mt-1 -mr-2 grid size-10 shrink-0 pointer-coarse:size-11 place-items-center rounded-control text-muted transition-colors hover:bg-elevated hover:text-ink"
              aria-label="Close"
            >
              <X aria-hidden="true" className="size-5" />
            </button>
          </div>
          <div className="px-5 pt-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:px-6 sm:pb-6">{children}</div>
        </div>
      ) : null}
    </dialog>
  )
}
