import { describe, expect, it } from 'vitest'
import { describeStorageUsage, formatBytes } from './storage'

describe('formatBytes', () => {
  it('formats with sensible precision', () => {
    expect(formatBytes(0)).toBe('0 B')
    expect(formatBytes(-5)).toBe('0 B')
    expect(formatBytes(Number.NaN)).toBe('0 B')
    expect(formatBytes(512)).toBe('512 B')
    expect(formatBytes(1536)).toBe('1.5 KB')
    expect(formatBytes(1.25 * 1024 ** 2)).toBe('1.25 MB')
    expect(formatBytes(12.34 * 1024 ** 2)).toBe('12.3 MB')
    expect(formatBytes(120 * 1024 ** 3)).toBe('120 GB')
  })
})

describe('describeStorageUsage', () => {
  it('reports labels and a clamped ratio', () => {
    expect(describeStorageUsage(1024, 4096)).toEqual({ usedLabel: '1 KB', quotaLabel: '4 KB', ratio: 0.25 })
    expect(describeStorageUsage(10, 0).ratio).toBeNull()
    expect(describeStorageUsage(10, 5).ratio).toBe(1)
  })
})
