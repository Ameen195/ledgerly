import { cn } from '../../lib/cn'

/** Shared look for text inputs, selects and textareas. */
export function controlClasses(invalid?: boolean, extra?: string) {
  return cn(
    'block w-full rounded-control border bg-surface px-3 text-[15px] text-ink placeholder:text-muted/70',
    'transition-[border-color,box-shadow] duration-150',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:border-accent',
    'disabled:cursor-not-allowed disabled:opacity-60',
    invalid ? 'border-danger' : 'border-line hover:border-line-strong',
    extra,
  )
}
