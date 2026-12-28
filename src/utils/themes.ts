import type { ThemeKey } from '@/types'

export interface ThemeOption {
  key: ThemeKey
  label: string
  symbol: string
}

export const THEME_OPTIONS: ThemeOption[] = [
  { key: 'default', label: 'Classique', symbol: '◌' },
  { key: 'winter', label: 'Noël / hiver', symbol: '❄️' },
  { key: 'stpatrick', label: 'Saint-Patrick', symbol: '☘️' },
  { key: 'spring', label: 'Printemps / Pâques', symbol: '🌷' },
  { key: 'summer', label: 'Été', symbol: '☀️' },
  { key: 'autumn', label: 'Automne / Halloween', symbol: '🎃' },
  { key: 'newyear', label: 'Nouvel An', symbol: '✨' },
]

export function resolveAutomaticTheme(date: Date): ThemeKey {
  const month = date.getMonth() + 1
  const day = date.getDate()
  if ((month === 12 && day >= 26) || (month === 1 && day <= 7)) return 'newyear'
  if ((month === 12 && day >= 1) || month === 2) return 'winter'
  if (month === 3 && day <= 17) return 'stpatrick'
  if ((month === 3 && day >= 18) || month === 4 || month === 5) return 'spring'
  if (month >= 6 && month <= 8) return 'summer'
  if (month === 9 || month === 10 || (month === 11 && day <= 15)) return 'autumn'
  return 'default'
}

export function getThemeOption(key: ThemeKey): ThemeOption {
  return THEME_OPTIONS.find((theme) => theme.key === key) ?? THEME_OPTIONS[0]
}
