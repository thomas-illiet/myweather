import { onMounted, onUnmounted, readonly, shallowRef } from 'vue'

import type { CurrentWeather, DailyForecast, HourlyForecast, LocationResult, WeatherSnapshot } from '@/types'

const CITY = 'Villeneuve-la-Garenne'
const COUNTRY_CODE = 'FR'
const TIMEZONE = 'Europe/Paris'
const REFRESH_INTERVAL_MS = 15 * 60 * 1000

interface GeocodingResponse {
  results?: Array<{
    name: string
    latitude: number
    longitude: number
    country: string
    country_code: string
    admin1?: string
  }>
}

interface ForecastResponse {
  current: {
    time: string
    temperature_2m: number
    apparent_temperature: number
    relative_humidity_2m: number
    precipitation: number
    wind_speed_10m: number
    weather_code: number
    is_day: number
  }
  hourly: {
    time: string[]
    temperature_2m: number[]
    precipitation_probability: number[]
    weather_code: number[]
  }
  daily: {
    time: string[]
    weather_code: number[]
    temperature_2m_max: number[]
    temperature_2m_min: number[]
    sunrise: string[]
    sunset: string[]
  }
}

export function useWeather() {
  const snapshot = shallowRef<WeatherSnapshot | null>(null)
  const isLoading = shallowRef(true)
  const errorMessage = shallowRef<string | null>(null)
  const lastUpdated = shallowRef<Date | null>(null)
  let refreshTimer: ReturnType<typeof setInterval> | undefined
  let controller: AbortController | undefined

  async function getJson<T>(url: URL): Promise<T> {
    const response = await fetch(url, { signal: controller?.signal })
    if (!response.ok) throw new Error(`Réponse HTTP ${response.status}`)
    return response.json() as Promise<T>
  }

  async function loadWeather() {
    controller?.abort()
    controller = new AbortController()
    isLoading.value = true
    errorMessage.value = null

    try {
      const geocodingUrl = new URL('https://geocoding-api.open-meteo.com/v1/search')
      geocodingUrl.search = new URLSearchParams({
        name: CITY,
        count: '10',
        language: 'fr',
        format: 'json',
      }).toString()
      const locations = await getJson<GeocodingResponse>(geocodingUrl)
      const match = locations.results?.find((location) => location.country_code === COUNTRY_CODE)
      if (!match) throw new Error('Ville introuvable')

      const location: LocationResult = {
        name: match.name,
        latitude: match.latitude,
        longitude: match.longitude,
        country: match.country,
        admin1: match.admin1,
      }

      const forecastUrl = new URL('https://api.open-meteo.com/v1/forecast')
      forecastUrl.search = new URLSearchParams({
        latitude: String(location.latitude),
        longitude: String(location.longitude),
        current: 'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,is_day',
        hourly: 'temperature_2m,precipitation_probability,weather_code',
        daily: 'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset',
        timezone: TIMEZONE,
        forecast_days: '5',
      }).toString()
      const data = await getJson<ForecastResponse>(forecastUrl)

      const current: CurrentWeather = {
        time: data.current.time,
        temperature: data.current.temperature_2m,
        apparentTemperature: data.current.apparent_temperature,
        humidity: data.current.relative_humidity_2m,
        precipitation: data.current.precipitation,
        windSpeed: data.current.wind_speed_10m,
        weatherCode: data.current.weather_code,
        isDay: data.current.is_day === 1,
      }
      const hourly: HourlyForecast[] = data.hourly.time.map((time, index) => ({
        time,
        temperature: data.hourly.temperature_2m[index],
        precipitationProbability: data.hourly.precipitation_probability[index],
        weatherCode: data.hourly.weather_code[index],
      }))
      const daily: DailyForecast[] = data.daily.time.map((date, index) => ({
        date,
        weatherCode: data.daily.weather_code[index],
        maxTemperature: data.daily.temperature_2m_max[index],
        minTemperature: data.daily.temperature_2m_min[index],
        sunrise: data.daily.sunrise[index],
        sunset: data.daily.sunset[index],
      }))

      snapshot.value = { location, current, hourly, daily }
      lastUpdated.value = new Date()
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      errorMessage.value = error instanceof Error
        ? `Les données météo sont indisponibles. ${error.message}.`
        : 'Les données météo sont indisponibles pour le moment.'
    } finally {
      isLoading.value = false
    }
  }

  onMounted(() => {
    void loadWeather()
    refreshTimer = setInterval(() => void loadWeather(), REFRESH_INTERVAL_MS)
  })

  onUnmounted(() => {
    controller?.abort()
    if (refreshTimer) clearInterval(refreshTimer)
  })

  return {
    snapshot: readonly(snapshot),
    isLoading: readonly(isLoading),
    errorMessage: readonly(errorMessage),
    lastUpdated: readonly(lastUpdated),
    refresh: loadWeather,
  }
}
