import { useLiveQuery } from 'dexie-react-hooks'
import { useCallback, useState } from 'react'
import { daysSinceBackup, shouldRemindBackup } from '../lib/backup'
import { db } from '../db/db'
import { toast } from '../store/toastStore'

export interface BackupState {
  expenseCount: number
  lastBackupAt: string | undefined
  snoozedUntil: string | undefined
  /** Whole days since the last backup; null if never. */
  daysSinceBackup: number | null
  /** Whether the dashboard backup reminder should show. */
  remind: boolean
}

/** Live: how much data there is and when it was last backed up. */
export function useBackupState(): BackupState | undefined {
  return useLiveQuery(async () => {
    const [expenseCount, last, snoozed] = await Promise.all([
      db.expenses.count(),
      db.meta.get('lastBackupAt'),
      db.meta.get('backupReminderSnoozedUntil'),
    ])
    const state = { expenseCount, lastBackupAt: last?.value, snoozedUntil: snoozed?.value }
    // Time-based values are computed here (when the data changes), not during render.
    const now = new Date()
    return { ...state, daysSinceBackup: daysSinceBackup(state.lastBackupAt, now), remind: shouldRemindBackup({ ...state, now }) }
  }, [])
}

/**
 * Export actions. JSON is the full backup (and counts as one for the backup
 * reminder); CSV is a spreadsheet-friendly copy of the expenses only.
 *
 * The export code is loaded on first use (dynamic import), so it isn't part
 * of the initial bundle. The service worker precaches it, so it works offline.
 */
export function useExport() {
  const [busy, setBusy] = useState<'json' | 'csv' | null>(null)

  const exportData = useCallback(async (kind: 'json' | 'csv') => {
    setBusy(kind)
    try {
      const [{ readSnapshot, recordBackup }, { buildCsvExport, buildJsonExport, exportFileName }, { downloadTextFile }] = await Promise.all([
        import('../db/dataTransfer'),
        import('../lib/exportFormat'),
        import('../components/data/download'),
      ])
      const snapshot = await readSnapshot()
      const now = new Date()
      if (kind === 'json') {
        downloadTextFile(exportFileName('json', now), JSON.stringify(buildJsonExport({ ...snapshot, now }), null, 2), 'application/json')
        await recordBackup(now)
        toast.success(`Backup downloaded: ${snapshot.expenses.length.toLocaleString('en-IN')} ${snapshot.expenses.length === 1 ? 'expense' : 'expenses'}.`)
      } else {
        downloadTextFile(exportFileName('csv', now), buildCsvExport(snapshot.expenses, snapshot.categories), 'text/csv;charset=utf-8')
        toast.success(`CSV downloaded: ${snapshot.expenses.length.toLocaleString('en-IN')} ${snapshot.expenses.length === 1 ? 'expense' : 'expenses'}.`)
      }
      return true
    } catch (error) {
      console.error(error)
      toast.error('The export could not be created. Your data is unchanged; please try again.')
      return false
    } finally {
      setBusy(null)
    }
  }, [])

  return { exportData, busy }
}
