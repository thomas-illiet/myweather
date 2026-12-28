import { describe, expect, it } from 'vitest'

import { isNightTime } from './nightMode'

describe('mode nuit automatique', () => {
  const sunrise = '2026-06-21T05:45:00+02:00'
  const sunset = '2026-06-21T21:55:00+02:00'

  it('est actif avant le lever et après le coucher', () => {
    expect(isNightTime(new Date('2026-06-21T04:30:00+02:00'), sunrise, sunset)).toBe(true)
    expect(isNightTime(new Date('2026-06-21T22:10:00+02:00'), sunrise, sunset)).toBe(true)
  })

  it('reste désactivé entre lever et coucher et sans données', () => {
    expect(isNightTime(new Date('2026-06-21T14:00:00+02:00'), sunrise, sunset)).toBe(false)
    expect(isNightTime(new Date(), undefined, undefined)).toBe(false)
  })
})
