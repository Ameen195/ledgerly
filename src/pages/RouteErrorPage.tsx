import { TriangleAlert } from 'lucide-react'
import { isRouteErrorResponse, useRouteError } from 'react-router'
import { Button, ButtonLink } from '../components/ui/Button'

/**
 * Shown when a route throws while rendering or when a lazy page chunk
 * fails to load (for example a stale deploy). Never a blank screen.
 */
export default function RouteErrorPage() {
  const error = useRouteError()
  const detail = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : 'Unknown error'

  return (
    <section role="alert" className="grid min-h-[60dvh] place-items-center px-4 text-center">
      <title>Something went wrong · Ledgerly</title>
      <div className="max-w-md">
        <TriangleAlert aria-hidden="true" className="mx-auto size-8 text-danger" strokeWidth={1.75} />
        <h1 className="mt-4 text-xl font-semibold tracking-tight">Something went wrong</h1>
        <p className="mt-2 text-sm text-muted">
          This screen failed to load. Your saved data is safe on this device. Reloading usually fixes it.
        </p>
        <p className="mt-3 rounded-control bg-elevated px-3 py-2 font-mono text-xs break-words text-muted">{detail}</p>
        <div className="mt-6 flex justify-center gap-2">
          <Button onClick={() => window.location.reload()}>Reload</Button>
          <ButtonLink to="/" variant="secondary">
            Dashboard
          </ButtonLink>
        </div>
      </div>
    </section>
  )
}
