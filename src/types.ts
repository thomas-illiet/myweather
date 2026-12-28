export interface LocationResult {
  name: string
  latitude: number
  longitude: number
  country: string
  admin1?: string
}

export interface CurrentWeather {
  time: string
  temperature: number
  apparentTemperature: number
  humidity: number
  precipitation: number
  windSpeed: number
  weatherCode: number
  isDay: boolean
}

export interface HourlyForecast {
  time: string
  temperature: number
  precipitationProbability: number
  weatherCode: number
}

export interface DailyForecast {
  date: string
  weatherCode: number
  maxTemperature: number
  minTemperature: number
  sunrise: string
  sunset: string
}

export interface WeatherSnapshot {
  location: LocationResult
  current: CurrentWeather
  hourly: HourlyForecast[]
  daily: DailyForecast[]
}

export type CameraStatus = 'off' | 'requesting' | 'ready' | 'unsupported' | 'insecure' | 'denied' | 'error'

export interface CameraDiagnostics {
  isSecureContext: boolean
  hasMediaDevices: boolean
  hasGetUserMedia: boolean
  isStandalone: boolean
}

export interface MotionMetrics {
  averageDifference: number
  changedPixelRatio: number
  noiseFloor: number
}

export type ThemeKey = 'default' | 'winter' | 'stpatrick' | 'spring' | 'summer' | 'autumn' | 'newyear'
export type ThemeMode = 'manual' | 'automatic'
export type NightMode = 'light' | 'dark' | 'automatic'
