import { create } from 'zustand'

export type ToastTone = 'success' | 'error' | 'warning' | 'info'

export interface Toast {
  id: number
  tone: ToastTone
  message: string
  action?: { label: string; onAction: () => void }
  /** Milliseconds before auto-dismiss. */
  duration: number
}

interface ToastState {
  toasts: Toast[]
  dismiss: (id: number) => void
}

let nextId = 1
const MAX_VISIBLE = 3

export const useToastStore = create<ToastState>()((set) => ({
  toasts: [],
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}))

interface ToastOptions {
  action?: Toast['action']
  duration?: number
}

function push(tone: ToastTone, message: string, options: ToastOptions = {}): number {
  const id = nextId++
  // Toasts with an action (e.g. Undo) stay longer so there is time to use them.
  const duration = options.duration ?? (options.action ? 8000 : tone === 'error' || tone === 'warning' ? 7000 : 4000)
  useToastStore.setState((s) => ({
    toasts: [...s.toasts, { id, tone, message, action: options.action, duration }].slice(-MAX_VISIBLE),
  }))
  return id
}

/** Show a notification from anywhere (components, event handlers, async code). */
export const toast = {
  success: (message: string, options?: ToastOptions) => push('success', message, options),
  error: (message: string, options?: ToastOptions) => push('error', message, options),
  warning: (message: string, options?: ToastOptions) => push('warning', message, options),
  info: (message: string, options?: ToastOptions) => push('info', message, options),
}
