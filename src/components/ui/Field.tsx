import { CircleAlert } from 'lucide-react'
import { useId, type ReactNode } from 'react'
import { cn } from '../../lib/cn'

/** Props a Field hands to its control so label, hint and error are wired up. */
export interface FieldControlProps {
  id: string
  'aria-invalid': boolean
  'aria-describedby': string | undefined
}

interface FieldProps {
  label: string
  error?: string
  hint?: ReactNode
  optional?: boolean
  className?: string
  /** Visually hide the label (it stays available to screen readers). */
  hideLabel?: boolean
  children: (control: FieldControlProps) => ReactNode
}

/**
 * Label + control + hint + error, with ids connected for screen readers:
 * the control's aria-describedby points at the hint and error text.
 */
export function Field({ label, error, hint, optional, className, hideLabel, children }: FieldProps) {
  const id = useId()
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined

  return (
    <div className={className}>
      <label htmlFor={id} className={cn('mb-1.5 flex items-baseline gap-1.5 text-sm font-medium text-ink', hideLabel && 'sr-only')}>
        {label}
        {optional ? <span className="text-xs font-normal text-muted">Optional</span> : null}
      </label>
      {children({ id, 'aria-invalid': Boolean(error), 'aria-describedby': describedBy })}
      {error ? (
        <p id={errorId} className="mt-1.5 flex items-start gap-1.5 text-[13px] text-danger">
          <CircleAlert aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
          {error}
        </p>
      ) : null}
      {hint ? (
        <p id={hintId} className="mt-1.5 text-xs text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

/** A fieldset-based group (for radio groups such as the category picker). */
export function FieldGroup({
  legend,
  error,
  errorId,
  children,
}: {
  legend: string
  error?: string
  errorId: string
  children: ReactNode
}) {
  return (
    <fieldset aria-describedby={error ? errorId : undefined}>
      <legend className="mb-1.5 text-sm font-medium text-ink">{legend}</legend>
      {children}
      {error ? (
        <p id={errorId} className="mt-1.5 flex items-start gap-1.5 text-[13px] text-danger">
          <CircleAlert aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
          {error}
        </p>
      ) : null}
    </fieldset>
  )
}
