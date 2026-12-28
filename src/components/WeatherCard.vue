<script setup lang="ts">
import type { CurrentWeather } from '@/types'
import { formatTemperature } from '@/utils/formatters'
import { getWeatherLabel } from '@/utils/weatherLabels'

const props = defineProps<{
  weather: CurrentWeather | null
  isLoading: boolean
  errorMessage: string | null
}>()

const emit = defineEmits<{
  refresh: []
}>()
</script>

<template>
  <section class="weather-card panel" aria-labelledby="current-weather-title">
    <div class="section-heading">
      <div>
        <p class="eyebrow">Maintenant</p>
        <h2 id="current-weather-title">Météo actuelle</h2>
      </div>
      <span v-if="weather" class="weather-icon" aria-hidden="true">{{ getWeatherLabel(weather.weatherCode, weather.isDay).icon }}</span>
    </div>

    <div v-if="isLoading && !weather" class="loading-state" role="status">Chargement de la météo…</div>
    <div v-else-if="errorMessage && !weather" class="error-state" role="alert">
      <p>{{ errorMessage }}</p>
      <button class="button button-secondary" type="button" @click="emit('refresh')">Réessayer</button>
    </div>
    <template v-else-if="weather">
      <div class="current-reading">
        <strong>{{ formatTemperature(weather.temperature) }}</strong>
        <div>
          <p class="condition">{{ getWeatherLabel(weather.weatherCode, weather.isDay).label }}</p>
          <p class="muted">Ressenti {{ formatTemperature(weather.apparentTemperature) }}</p>
        </div>
      </div>
      <div class="metric-grid">
        <div class="metric"><span>Humidité</span><strong>{{ Math.round(weather.humidity) }} %</strong></div>
        <div class="metric"><span>Vent</span><strong>{{ Math.round(weather.windSpeed) }} km/h</strong></div>
        <div class="metric"><span>Précipitations</span><strong>{{ weather.precipitation.toFixed(1) }} mm</strong></div>
      </div>
    </template>
  </section>
</template>

<style scoped>
.weather-card { min-height: 270px; }
.weather-icon { font-size: 4.5rem; line-height: 1; }
.current-reading { display: flex; align-items: center; gap: 1.4rem; margin: 1.5rem 0 1.8rem; }
.current-reading strong { font-size: clamp(4.5rem, 11vw, 7rem); letter-spacing: -0.08em; line-height: .9; }
.condition { margin: 0 0 .35rem; font-size: 1.35rem; font-weight: 700; }
.metric-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: .75rem; }
.metric { display: grid; gap: .25rem; padding: .8rem; border-radius: 1rem; background: rgba(255,255,255,.07); }
.metric span { color: var(--color-muted); font-size: .78rem; }
.metric strong { font-size: 1.05rem; }
.loading-state, .error-state { min-height: 170px; display: grid; place-content: center; gap: 1rem; text-align: center; color: var(--color-muted); }
@media (max-width: 580px) { .metric-grid { grid-template-columns: 1fr; } .current-reading strong { font-size: 4.2rem; } }
</style>
