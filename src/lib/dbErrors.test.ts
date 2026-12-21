import { describe, expect, it } from 'vitest'
import { describeDatabaseError, describeWriteError } from './dbErrors'

const named = (name: string, inner?: unknown) => Object.assign(new Error(name), { name, inner })

describe('describeDatabaseError', () => {
  it('unwraps Dexie OpenFailedError to the real cause', () => {
    const err = named('OpenFailedError', named('QuotaExceededError'))
    expect(describeDatabaseError(err).title).toMatch(/out of storage/)
  })

  it('explains private-mode / blocked storage as not retryable', () => {
    const result = describeDatabaseError(named('MissingAPIError'))
    expect(result.title).toBe('Storage is not available')
    expect(result.retryable).toBe(false)
  })

  it('asks for a reload when the data is from a newer app version', () => {
    expect(describeDatabaseError(named('OpenFailedError', named('VersionError'))).retryable).toBe(false)
  })

  it('falls back to a generic, retryable message', () => {
    const result = describeDatabaseError('weird')
    expect(result.retryable).toBe(true)
    expect(result.title).toBe('Your data could not be loaded')
  })
})

describe('describeWriteError', () => {
  it('maps quota and constraint errors', () => {
    expect(describeWriteError(named('AbortError', named('QuotaExceededError')))).toMatch(/out of storage/)
    expect(describeWriteError(named('ConstraintError'))).toMatch(/already in use/)
  })

  it('passes through our own repository messages', () => {
    expect(describeWriteError(new Error('This category no longer exists.'))).toBe(
      'Not saved: This category no longer exists.',
    )
  })
})
