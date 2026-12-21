import { describe, expect, it } from 'vitest'
import { daysSinceBackup, shouldRemindBackup } from './backup'

const now = new Date('2026-12-21T12:00:00.000Z')
const daysAgo = (n: number) => new Date(now.getTime() - n * 86_400_000).toISOString()
const base = { expenseCount: 25, lastBackupAt: undefined, snoozedUntil: undefined, now }

describe('shouldRemindBackup', () => {
  it('stays quiet until there is enough data to lose', () => {
    expect(shouldRemindBackup({ ...base, expenseCount: 19 })).toBe(false)
    expect(shouldRemindBackup({ ...base, expenseCount: 20 })).toBe(true)
  })

  it('reminds when there has never been a backup, or the last one is 30+ days old', () => {
    expect(shouldRemindBackup(base)).toBe(true)
    expect(shouldRemindBackup({ ...base, lastBackupAt: daysAgo(29) })).toBe(false)
    expect(shouldRemindBackup({ ...base, lastBackupAt: daysAgo(30) })).toBe(true)
  })

  it('respects a snooze until it expires', () => {
    expect(shouldRemindBackup({ ...base, snoozedUntil: daysAgo(-3) })).toBe(false)
    expect(shouldRemindBackup({ ...base, snoozedUntil: daysAgo(1) })).toBe(true)
  })

  it('treats unreadable timestamps as missing', () => {
    expect(shouldRemindBackup({ ...base, lastBackupAt: 'garbage', snoozedUntil: 'nope' })).toBe(true)
  })
})

describe('daysSinceBackup', () => {
  it('counts whole days', () => {
    expect(daysSinceBackup(undefined, now)).toBeNull()
    expect(daysSinceBackup(daysAgo(0.5), now)).toBe(0)
    expect(daysSinceBackup(daysAgo(12), now)).toBe(12)
  })
})
