import { describe, expect, it } from 'vitest'

import { getThemeOption, resolveAutomaticTheme } from './themes'

describe('thèmes saisonniers', () => {
  it('choisit les périodes événementielles avant les saisons générales', () => {
    expect(resolveAutomaticTheme(new Date(2026, 11, 31))).toBe('newyear')
    expect(resolveAutomaticTheme(new Date(2026, 2, 10))).toBe('stpatrick')
    expect(resolveAutomaticTheme(new Date(2026, 9, 31))).toBe('autumn')
    expect(resolveAutomaticTheme(new Date(2026, 6, 15))).toBe('summer')
  })

  it('retourne une option lisible pour chaque clé', () => {
    expect(getThemeOption('spring').label).toBe('Printemps / Pâques')
    expect(getThemeOption('default').symbol).toBe('◌')
  })
})
