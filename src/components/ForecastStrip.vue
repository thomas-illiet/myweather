<script setup lang="ts">
import type { DailyForecast, HourlyForecast } from '@/types'
import { computed } from 'vue'

import { formatShortDate, formatTemperature, formatTime } from '@/utils/formatters'
import { getWeatherLabel } from '@/utils/weatherLabels'

const props = defineProps<{
  hourly: HourlyForecast[]
  daily: DailyForecast[]
  isLoading: boolean
}>()

const hourlyVisible = computed(() => props.hourly.slice(0, 8))
const dailyVisible = computed(() => props.daily.slice(0, 5))
</script>

<template>
  <section class="forecast-section" aria-labelledby="forecast-title">
    <div class="section-heading section-heading-wide">
      <div>
        <p class="eyebrow">À venir</p>
        <h2 id="forecast-title">Prévisions</h2>
      </div>
      <span class="muted">Prochaines heures et jours</span>
    </div>

    <div v-if="isLoading && !hourly.length" class="panel loading-state" role="status">Prévisions en cours de chargement…</div>
    <template v-else>
      <div class="hourly-row" aria-label="Prévisions horaires">
        <article v-for="(item, index) in hourlyVisible" :key="item.time" class="forecast-card panel" :class="{ 'forecast-card-current': index === 0 }">
          <p class="forecast-time">{{ index === 0 ? 'Maintenant' : formatTime(item.time) }}</p>
          <span class="forecast-icon" aria-hidden="true">{{ getWeatherLabel(item.weatherCode).icon }}</span>
          <strong>{{ formatTemperature(item.temperature) }}</strong>
          <span class="rain-chance">{{ item.precipitationProbability }} % pluie</span>
        </article>
      </div>
      <div class="daily-row" aria-label="Prévisions sur cinq jours">
        <article v-for="item in dailyVisible" :key="item.date" class="daily-card">
          <div><strong>{{ formatShortDate(item.date) }}</strong><span>{{ getWeatherLabel(item.weatherCode).label }}</span></div>
          <span class="forecast-icon" aria-hidden="true">{{ getWeatherLabel(item.weatherCode).icon }}</span>
          <strong>{{ formatTemperature(item.maxTemperature) }} <span class="min-temperature">{{ formatTemperature(item.minTemperature) }}</span></strong>
        </article>
      </div>
    </template>
  </section>
</template>

<style scoped>
.section-heading-wide { margin-bottom: 1rem; }
.section-heading-wide > .muted { align-self: end; }
.hourly-row { display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); gap: .55rem; padding-bottom: .2rem; }
.forecast-card { display: grid; justify-items: center; gap: .4rem; min-width: 0; min-height: 150px; padding: .75rem .45rem; text-align: center; }
.forecast-card-current { border-color: rgba(114, 226, 190, .65); background: rgba(114, 226, 190, .1); }
.forecast-time { margin: 0; color: var(--color-muted); font-size: .8rem; }
.forecast-icon { font-size: 2rem; line-height: 1; }
.forecast-card > strong { font-size: 1.5rem; }
.rain-chance { color: var(--color-accent); font-size: .75rem; }
.daily-row { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: .6rem; margin-top: .75rem; }
.daily-card { display: flex; align-items: center; justify-content: space-between; gap: .4rem; min-width: 0; padding: .7rem; border-top: 1px solid var(--color-border); }
.daily-card > div { display: grid; gap: .25rem; min-width: 0; }
.daily-card > div > strong { text-transform: capitalize; }
.daily-card > div > span { overflow: hidden; color: var(--color-muted); font-size: .75rem; text-overflow: ellipsis; white-space: nowrap; }
.daily-card > strong { white-space: nowrap; }
.min-temperature { color: var(--color-muted); font-weight: 500; }
.loading-state { padding: 2rem; color: var(--color-muted); text-align: center; }
@media (max-width: 800px) { .hourly-row { grid-template-columns: repeat(4, minmax(0, 1fr)); } .daily-row { grid-template-columns: repeat(5, minmax(0, 1fr)); } .forecast-card { min-height: 125px; } .forecast-card > strong { font-size: 1.2rem; } .forecast-icon { font-size: 1.6rem; } }
@media (max-height: 850px) and (orientation: landscape) { .section-heading-wide { margin-bottom: .5rem; } .forecast-card { min-height: 112px; padding: .5rem .3rem; } .daily-card { padding: .5rem; } .forecast-card > strong { font-size: 1.15rem; } .forecast-icon { font-size: 1.4rem; } }
</style>
