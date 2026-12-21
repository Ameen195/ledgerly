import { DatabaseZap } from 'lucide-react'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { db } from '../../db/db'
import { describeDatabaseError, type FriendlyDbError } from '../../lib/dbErrors'
import { Button } from '../ui/Button'
import { PageLoader } from '../ui/Spinner'

type GateState =
  | { status: 'opening' }
  | { status: 'ready' }
  | { status: 'error'; error: FriendlyDbError; detail: string }

/**
 * Opens IndexedDB before rendering the app, so every page can assume the
 * database is ready, and shows a clear screen instead of a broken UI when
 * it cannot be opened.
 */
export function DatabaseGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<GateState>({ status: db.isOpen() ? 'ready' : 'opening' })

  // Opens the database and reports the outcome. The initial "opening" state
  // comes from useState above; a retry sets it from the click handler.
  const open = useCallback(() => {
    db.open().then(
      () => setState({ status: 'ready' }),
      (err: unknown) =>
        setState({
          status: 'error',
          error: describeDatabaseError(err),
          detail: err instanceof Error ? `${err.name}: ${err.message}` : String(err),
        }),
    )
  }, [])

  useEffect(() => {
    if (!db.isOpen()) open()

    // Another tab is upgrading the schema (a new app version). Close our
    // connection so the upgrade isn't blocked, and ask the user to reload.
    const onVersionChange = () => {
      db.close({ disableAutoOpen: true })
      setState({
        status: 'error',
        error: {
          title: 'The app was updated in another tab',
          message: 'Reload this tab to keep using the latest version. Your data is safe.',
          retryable: false,
        },
        detail: 'versionchange',
      })
      return false // tell Dexie we handled it
    }
    db.on('versionchange', onVersionChange)
    return () => db.on('versionchange').unsubscribe(onVersionChange)
  }, [open])

  if (state.status === 'opening') return <PageLoader label="Opening your data" />
  if (state.status === 'error') {
    const retry = () => {
      setState({ status: 'opening' })
      open()
    }
    return <DatabaseErrorScreen error={state.error} detail={state.detail} onRetry={retry} />
  }
  return <>{children}</>
}

interface DatabaseErrorScreenProps {
  error: FriendlyDbError
  detail: string
  onRetry: () => void
}

export function DatabaseErrorScreen({ error, detail, onRetry }: DatabaseErrorScreenProps) {
  return (
    <main className="grid min-h-dvh place-items-center px-4">
      <section role="alert" aria-labelledby="db-error-title" className="w-full max-w-md text-center">
        <DatabaseZap aria-hidden="true" className="mx-auto size-9 text-danger" strokeWidth={1.5} />
        <h1 id="db-error-title" className="mt-4 text-xl font-semibold tracking-tight">
          {error.title}
        </h1>
        <p className="mt-2 text-sm text-muted">{error.message}</p>
        <div className="mt-6 flex justify-center gap-2">
          {error.retryable ? <Button onClick={onRetry}>Try again</Button> : null}
          <Button variant={error.retryable ? 'secondary' : 'primary'} onClick={() => window.location.reload()}>
            Reload
          </Button>
        </div>
        <details className="mt-6 text-left text-xs text-muted">
          <summary className="cursor-pointer text-center">Technical details</summary>
          <p className="mt-2 rounded-control bg-elevated px-3 py-2 font-mono break-words">{detail}</p>
        </details>
      </section>
    </main>
  )
}
