import { describe, expect, it } from 'vitest'

import { formatTemperature, formatTime } from './formatters'

describe('formatters météo', () => {
  it('arrondit une température avec le signe degré', () => {
    expect(formatTemperature(12.7)).toBe('13°')
    expect(formatTemperature(-2.2)).toBe('-2°')
  })

  it('formate une heure ISO en heure française', () => {
    expect(formatTime('2026-12-28T09:00:00+01:00')).toContain('09:00')
  })
})
