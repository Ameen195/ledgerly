/**
 * When to nudge people to download a backup. Data lives only in this
 * browser, so a backup file is the only protection against the browser
 * clearing storage, a lost phone, or a reset.
 */
export const BACKUP_MIN_EXPENSES = 20
export const BACKUP_INTERVAL_DAYS = 30
export const BACKUP_SNOOZE_DAYS = 7

const DAY_MS = 86_400_000

export interface BackupReminderInput {
  expenseCount: number
  /** ISO timestamp of the last export, if any. */
  lastBackupAt: string | undefined
  /** ISO timestamp until which the reminder is snoozed, if any. */
  snoozedUntil: string | undefined
  now: Date
}

function parseTime(iso: string | undefined): number | null {
  if (!iso) return null
  const t = Date.parse(iso)
  return Number.isNaN(t) ? null : t
}

export function shouldRemindBackup({ expenseCount, lastBackupAt, snoozedUntil, now }: BackupReminderInput): boolean {
  if (expenseCount < BACKUP_MIN_EXPENSES) return false
  const snooze = parseTime(snoozedUntil)
  if (snooze !== null && snooze > now.getTime()) return false
  const last = parseTime(lastBackupAt)
  return last === null || now.getTime() - last >= BACKUP_INTERVAL_DAYS * DAY_MS
}

/** Whole days since the last backup, or null if there has never been one. */
export function daysSinceBackup(lastBackupAt: string | undefined, now: Date): number | null {
  const last = parseTime(lastBackupAt)
  return last === null ? null : Math.max(0, Math.floor((now.getTime() - last) / DAY_MS))
}
