import { describe, expect, it } from 'vitest'
import { axisTicks } from './axis'

describe('axisTicks', () => {
  it('uses round steps and stops just above the largest value', () => {
    expect(axisTicks(19_500)).toEqual([0, 5_000, 10_000, 15_000, 20_000])
    expect(axisTicks(26_000)).toEqual([0, 10_000, 20_000, 30_000])
    expect(axisTicks(12_000)).toEqual([0, 2_500, 5_000, 7_500, 10_000, 12_500])
  })

  it('ends on the largest value when that is already round', () => {
    expect(axisTicks(10_000)).toEqual([0, 2_000, 4_000, 6_000, 8_000, 10_000])
  })

  it('always covers the value, in two to five steps', () => {
    for (let max = 1; max < 10_000_000; max = Math.ceil(max * 1.07)) {
      const ticks = axisTicks(max)
      expect(ticks.at(-1)).toBeGreaterThanOrEqual(max)
      expect(ticks.length).toBeGreaterThanOrEqual(3)
      expect(ticks.length).toBeLessThanOrEqual(6)
    }
  })

  it('has only a baseline when nothing was spent', () => {
    expect(axisTicks(0)).toEqual([0])
  })
})
