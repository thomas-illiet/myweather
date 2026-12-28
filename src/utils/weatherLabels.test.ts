import { describe, expect, it } from 'vitest'

import { getWeatherLabel } from './weatherLabels'

describe('libellés météo WMO', () => {
  it('traduit les codes courants en français', () => {
    expect(getWeatherLabel(0).label).toBe('Ciel dégagé')
    expect(getWeatherLabel(63).label).toBe('Pluie')
    expect(getWeatherLabel(95).label).toBe('Orage')
  })

  it('utilise une lune la nuit pour un ciel dégagé', () => {
    expect(getWeatherLabel(0, false).icon).toBe('🌙')
  })
})
