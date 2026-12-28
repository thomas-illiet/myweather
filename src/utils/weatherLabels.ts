export interface WeatherLabel {
  label: string
  icon: string
}

export function getWeatherLabel(code: number, isDay = true): WeatherLabel {
  if (code === 0) return { label: 'Ciel dégagé', icon: isDay ? '☀️' : '🌙' }
  if ([1, 2].includes(code)) return { label: 'Partiellement nuageux', icon: isDay ? '🌤️' : '☁️' }
  if (code === 3) return { label: 'Couvert', icon: '☁️' }
  if ([45, 48].includes(code)) return { label: 'Brouillard', icon: '🌫️' }
  if ([51, 53, 55].includes(code)) return { label: 'Bruine', icon: '🌦️' }
  if ([56, 57].includes(code)) return { label: 'Bruine verglaçante', icon: '🌧️' }
  if ([61, 63, 65].includes(code)) return { label: 'Pluie', icon: '🌧️' }
  if ([66, 67].includes(code)) return { label: 'Pluie verglaçante', icon: '🌧️' }
  if ([71, 73, 75, 77].includes(code)) return { label: 'Neige', icon: '🌨️' }
  if ([80, 81, 82].includes(code)) return { label: 'Averses', icon: '🌦️' }
  if ([85, 86].includes(code)) return { label: 'Averses de neige', icon: '🌨️' }
  if ([95, 96, 99].includes(code)) return { label: 'Orage', icon: '⛈️' }
  return { label: 'Conditions variables', icon: '🌡️' }
}
