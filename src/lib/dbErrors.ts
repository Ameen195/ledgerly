/**
 * Turn low-level IndexedDB / Dexie errors into messages a person can act on.
 * Dexie wraps open failures in an OpenFailedError whose `inner` holds the cause.
 */

export interface FriendlyDbError {
  title: string
  message: string
  /** Whether "Try again" could plausibly help. */
  retryable: boolean
}

interface ErrorLike {
  name?: unknown
  message?: unknown
  inner?: unknown
}

function rootError(error: unknown): ErrorLike {
  let current = error as ErrorLike | null | undefined
  // Follow Dexie's `inner` chain to the original browser error.
  for (let depth = 0; depth < 5 && current?.inner; depth++) current = current.inner as ErrorLike
  return current ?? {}
}

export function describeDatabaseError(error: unknown): FriendlyDbError {
  const root = rootError(error)
  const name = typeof root.name === 'string' ? root.name : ''
  const outerName = typeof (error as ErrorLike)?.name === 'string' ? ((error as ErrorLike).name as string) : ''

  if (name === 'QuotaExceededError' || outerName === 'QuotaExceededError') {
    return {
      title: 'Your device is out of storage space',
      message: 'Free up some space on this device, then try again. Your existing data has not been changed.',
      retryable: true,
    }
  }

  if (name === 'VersionError') {
    return {
      title: 'A newer version of the app saved your data',
      message:
        'This copy of the app is older than the data on this device. Reload the page to get the latest version.',
      retryable: false,
    }
  }

  if (name === 'MissingAPIError' || name === 'InvalidStateError' || name === 'SecurityError') {
    return {
      title: 'Storage is not available',
      message:
        'This browser is blocking on-device storage, which usually happens in private or incognito windows ' +
        'or when site data is disabled. Open the app in a normal window to use it.',
      retryable: false,
    }
  }

  if (name === 'DatabaseClosedError') {
    return {
      title: 'The database was closed',
      message: 'The app was updated or the data was cleared in another tab. Reload to continue.',
      retryable: false,
    }
  }

  return {
    title: 'Your data could not be loaded',
    message: 'Something went wrong while opening the on-device database. Your data has not been changed.',
    retryable: true,
  }
}

/** One-line message for failed writes, shown in a toast. */
export function describeWriteError(error: unknown): string {
  const root = rootError(error)
  if (root.name === 'QuotaExceededError') return 'Not saved: this device is out of storage space.'
  if (root.name === 'ConstraintError') return 'Not saved: that name is already in use.'
  if (error instanceof Error && error.message) return `Not saved: ${error.message}`
  return 'Not saved: something went wrong. Please try again.'
}
