/**
 * Persistent storage.
 *
 * By default, browsers may evict IndexedDB data from "best-effort" storage
 * when the device runs low on space. `navigator.storage.persist()` asks the
 * browser to keep it. Chrome decides silently (installed PWAs and frequently
 * used sites are usually granted); Firefox may show a prompt.
 *
 * Even when granted, the user can still clear site data, and uninstalling
 * the browser or resetting the device removes it. Exports are the real backup.
 */

import { getMeta, setMeta } from './repositories'

export type PersistenceStatus = 'granted' | 'not-granted' | 'unsupported'

function storageManager(): StorageManager | undefined {
  return typeof navigator !== 'undefined' && navigator.storage ? navigator.storage : undefined
}

export async function getPersistenceStatus(): Promise<PersistenceStatus> {
  const storage = storageManager()
  if (!storage?.persisted) return 'unsupported'
  try {
    return (await storage.persisted()) ? 'granted' : 'not-granted'
  } catch {
    return 'unsupported'
  }
}

export async function requestPersistence(): Promise<PersistenceStatus> {
  const storage = storageManager()
  if (!storage?.persist) return 'unsupported'
  try {
    return (await storage.persist()) ? 'granted' : 'not-granted'
  } catch {
    return 'not-granted'
  }
}

/**
 * Ask for persistent storage once, right after the first expense is saved:
 * that's when there is data worth protecting, and browsers are more willing
 * to grant it after real use. Never throws; storage problems must not block saving.
 */
export async function requestPersistenceOnce(): Promise<void> {
  try {
    if (await getMeta('persistRequested')) return
    await setMeta('persistRequested', 'true')
    await requestPersistence()
  } catch {
    // Ignore: the Settings page shows the current status and lets the user retry.
  }
}

export interface StorageEstimateInfo {
  usageBytes: number
  quotaBytes: number
}

export async function getStorageEstimate(): Promise<StorageEstimateInfo | null> {
  const storage = storageManager()
  if (!storage?.estimate) return null
  try {
    const { usage = 0, quota = 0 } = await storage.estimate()
    return { usageBytes: usage, quotaBytes: quota }
  } catch {
    return null
  }
}
