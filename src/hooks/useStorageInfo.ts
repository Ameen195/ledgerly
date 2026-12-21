import { useCallback, useEffect, useState } from 'react'
import { getPersistenceStatus, getStorageEstimate, type PersistenceStatus, type StorageEstimateInfo } from '../db/persistence'
import { useExpenseCount } from './useData'

export interface StorageInfo {
  status: PersistenceStatus
  /** null when the browser doesn't report usage. */
  estimate: StorageEstimateInfo | null
}

async function readStorageInfo(): Promise<StorageInfo> {
  const [status, estimate] = await Promise.all([getPersistenceStatus(), getStorageEstimate()])
  return { status, estimate }
}

/**
 * Persistent-storage status and usage. `info` is undefined until the first
 * read finishes; usage is re-read whenever the number of expenses changes.
 */
export function useStorageInfo(): { info: StorageInfo | undefined; refresh: () => Promise<void> } {
  const [info, setInfo] = useState<StorageInfo>()
  const expenseCount = useExpenseCount()

  useEffect(() => {
    let cancelled = false
    void readStorageInfo().then((next) => {
      if (!cancelled) setInfo(next)
    })
    return () => {
      cancelled = true
    }
  }, [expenseCount])

  const refresh = useCallback(async () => setInfo(await readStorageInfo()), [])
  return { info, refresh }
}
