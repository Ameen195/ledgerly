import { ShieldCheck } from 'lucide-react'
import { useExport, type BackupState } from '../../hooks/useDataTransfer'
import { BACKUP_SNOOZE_DAYS } from '../../lib/backup'
import { Button } from '../ui/Button'

/**
 * Dashboard nudge: shown once there are enough expenses to be worth
 * protecting and no backup in 30 days. "Later" snoozes it for a week.
 */
export function BackupReminder({ state }: { state: BackupState }) {
  const { exportData, busy } = useExport()

  if (!state.remind) return null
  const days = state.daysSinceBackup

  return (
    <section
      aria-labelledby="backup-reminder-title"
      className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4 shadow-card sm:flex-row sm:items-center"
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-elevated text-muted">
        <ShieldCheck aria-hidden="true" className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <h2 id="backup-reminder-title" className="text-sm font-semibold text-ink">
          {days === null ? 'Back up your expenses' : `Your last backup was ${days} days ago`}
        </h2>
        <p className="mt-0.5 text-sm text-muted">
          Your {state.expenseCount.toLocaleString('en-IN')} expenses live only in this browser. A backup file keeps them safe if browser data is cleared.
        </p>
      </div>
      <div className="flex shrink-0 gap-2">
        <Button variant="ghost" size="sm" onClick={() => void import('../../db/dataTransfer').then((m) => m.snoozeBackupReminder(BACKUP_SNOOZE_DAYS))}>
          Later
        </Button>
        <Button variant="secondary" size="sm" onClick={() => void exportData('json')} disabled={busy !== null} aria-busy={busy === 'json'}>
          {busy === 'json' ? 'Preparing…' : 'Download backup'}
        </Button>
      </div>
    </section>
  )
}
