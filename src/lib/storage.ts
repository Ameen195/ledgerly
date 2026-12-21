/** Formatting for the Settings → Storage section. Pure. */

const UNITS = ['B', 'KB', 'MB', 'GB', 'TB'] as const

/** 1536 -> "1.5 KB", 0 -> "0 B". Binary units (1 KB = 1024 B), as browsers report bytes. */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  let value = bytes
  let unit = 0
  while (value >= 1024 && unit < UNITS.length - 1) {
    value /= 1024
    unit++
  }
  const digits = unit === 0 || value >= 100 ? 0 : value >= 10 ? 1 : 2
  return `${Number(value.toFixed(digits)).toLocaleString('en-IN')} ${UNITS[unit]}`
}

export interface StorageUsage {
  usedLabel: string
  quotaLabel: string
  /** 0..1, or null when the browser reports no quota. */
  ratio: number | null
}

export function describeStorageUsage(usageBytes: number, quotaBytes: number): StorageUsage {
  return {
    usedLabel: formatBytes(usageBytes),
    quotaLabel: formatBytes(quotaBytes),
    ratio: quotaBytes > 0 ? Math.min(1, Math.max(0, usageBytes / quotaBytes)) : null,
  }
}
