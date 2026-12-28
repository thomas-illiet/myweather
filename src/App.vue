<script setup lang="ts">
import { computed, onMounted, onUnmounted, shallowRef, useTemplateRef, watch } from 'vue'

import ForecastStrip from '@/components/ForecastStrip.vue'
import FestiveDecorations from '@/components/FestiveDecorations.vue'
import SettingsPanel from '@/components/SettingsPanel.vue'
import WeatherCard from '@/components/WeatherCard.vue'
import { useScreenWake } from '@/composables/useScreenWake'
import { useDecorations } from '@/composables/useDecorations'
import { useNightMode } from '@/composables/useNightMode'
import { useTheme } from '@/composables/useTheme'
import { useWeather } from '@/composables/useWeather'
import { formatTime, formatUpdatedAt } from '@/utils/formatters'
import type { NightMode, ThemeKey, ThemeMode } from '@/types'

const { snapshot, isLoading, errorMessage, lastUpdated, refresh } = useWeather()
const { mode: themeMode, manualTheme, activeTheme, activeThemeLabel, themeClass } = useTheme()
const { enabled: decorationsEnabled } = useDecorations()
const sunrise = computed(() => snapshot.value?.daily[0]?.sunrise)
const sunset = computed(() => snapshot.value?.daily[0]?.sunset)
const { mode: nightMode, isNight } = useNightMode({ sunrise, sunset })
const cameraPreview = useTemplateRef<HTMLVideoElement>('cameraPreview')
const actionsMenu = useTemplateRef<HTMLElement>('actionsMenu')
const cameraEnabled = shallowRef(false)
const inactivitySeconds = shallowRef(180)
const showSettings = shallowRef(false)

const { isDimmed, cameraStatus, cameraDiagnostics, cameraErrorMessage, lastMotionAt, motionReady, motionMetrics, lastWakeReason, wakeScreen, startCamera, stopCamera } = useScreenWake({
  inactivitySeconds,
  cameraEnabled,
  videoElement: cameraPreview,
})

const locationLabel = computed(() => snapshot.value?.location.name || 'Villeneuve-la-Garenne')
const appVersion = __APP_VERSION__
const browserUrl = typeof window === 'undefined' ? '' : window.location.href
const serviceWorkerUpdateAvailable = shallowRef(false)
function readStoredSettings() {
  try {
    const storedDelay = Number(localStorage.getItem('myweather.inactivitySeconds'))
    if (Number.isFinite(storedDelay)) inactivitySeconds.value = Math.min(600, Math.max(30, storedDelay))
  } catch {
    // Le stockage local est facultatif, notamment en navigation privée.
  }
}

watch(inactivitySeconds, (value) => {
  try { localStorage.setItem('myweather.inactivitySeconds', String(value)) } catch { /* facultatif */ }
})

onMounted(() => {
  readStoredSettings()
  window.addEventListener('myweather:sw-updated', onServiceWorkerUpdate)
  window.addEventListener('pointerdown', closeActionsOnOutsideClick)
  window.addEventListener('keydown', closeActionsOnEscape)
})

onUnmounted(() => {
  window.removeEventListener('myweather:sw-updated', onServiceWorkerUpdate)
  window.removeEventListener('pointerdown', closeActionsOnOutsideClick)
  window.removeEventListener('keydown', closeActionsOnEscape)
})

function onServiceWorkerUpdate() {
  serviceWorkerUpdateAvailable.value = true
}

function reloadForUpdate() {
  window.location.reload()
}

function closeActionsOnOutsideClick(event: PointerEvent) {
  if (showSettings.value && actionsMenu.value && event.target instanceof Node && !actionsMenu.value.contains(event.target)) {
    showSettings.value = false
  }
}

function closeActionsOnEscape(event: KeyboardEvent) {
  if (event.key === 'Escape') showSettings.value = false
}

function activateCamera() {
  cameraEnabled.value = true
  void startCamera()
}

function restartCamera() {
  cameraEnabled.value = true
  void startCamera()
}

function disableCamera() {
  cameraEnabled.value = false
  stopCamera()
}
</script>

<template>
  <main class="app-shell" :class="[themeClass, { 'is-dimmed': isDimmed, 'is-night': isNight }]">
    <FestiveDecorations :theme="activeTheme" :enabled="decorationsEnabled" />
    <div class="dashboard-glow" aria-hidden="true"></div>
    <header class="topbar">
      <div>
        <p class="eyebrow">Tableau de bord ambiant</p>
        <h1>{{ locationLabel }}</h1>
        <p class="subtitle">Une météo claire pour bien commencer la journée</p>
      </div>
      <div ref="actionsMenu" class="actions-anchor">
        <button class="actions-button" type="button" aria-label="Ouvrir les actions" aria-haspopup="dialog" :aria-expanded="showSettings" aria-controls="actions-panel" @click="showSettings = !showSettings">
          <span aria-hidden="true">☰</span><span>Actions</span>
        </button>
        <SettingsPanel
          v-if="showSettings"
          id="actions-panel"
          :camera-status="cameraStatus"
          :camera-diagnostics="cameraDiagnostics"
          :camera-error-message="cameraErrorMessage"
          :last-motion-at="lastMotionAt"
          :motion-ready="motionReady"
          :motion-metrics="motionMetrics"
          :browser-url="browserUrl"
          :inactivity-seconds="inactivitySeconds"
          :theme-mode="themeMode"
          :manual-theme="manualTheme"
          :night-mode="nightMode"
          :decorations-enabled="decorationsEnabled"
          @update:theme-mode="themeMode = $event as ThemeMode"
          @update:manual-theme="manualTheme = $event as ThemeKey"
          @update:night-mode="nightMode = $event as NightMode"
          @update:decorations-enabled="decorationsEnabled = $event"
          @enable-camera="activateCamera"
          @restart-camera="restartCamera"
          @disable-camera="disableCamera"
          @update:inactivity-seconds="inactivitySeconds = $event"
          @refresh-weather="refresh"
          @test-wake="wakeScreen('Test manuel')"
          @close="showSettings = false"
        />
      </div>
    </header>

    <aside v-if="serviceWorkerUpdateAvailable" class="update-callout panel" aria-live="polite">
      <span>Une nouvelle version est disponible.</span>
      <button class="button button-primary" type="button" @click="reloadForUpdate">Recharger</button>
    </aside>

    <div class="dashboard-grid">
      <WeatherCard :weather="snapshot?.current ?? null" :is-loading="isLoading" :error-message="errorMessage" @refresh="refresh" />
      <section class="sun-card panel" aria-label="Lever et coucher du soleil">
        <p class="eyebrow">Lumière du jour</p>
        <div v-if="snapshot?.daily[0]" class="sun-times">
          <div><span class="sun-symbol">☀</span><small>Lever</small><strong>{{ formatTime(snapshot.daily[0].sunrise) }}</strong></div>
          <div><span class="sun-symbol sun-symbol-evening">☼</span><small>Coucher</small><strong>{{ formatTime(snapshot.daily[0].sunset) }}</strong></div>
        </div>
        <div v-else class="loading-state">Calcul en cours…</div>
        <p class="muted sun-caption">Prévisions actualisées automatiquement toutes les 15 minutes.</p>
      </section>
    </div>

    <ForecastStrip :hourly="snapshot?.hourly ?? []" :daily="snapshot?.daily ?? []" :is-loading="isLoading" />

    <footer class="app-footer">
      <span>Données météo : <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a></span>
      <span>{{ activeThemeLabel }}<span v-if="isNight"> · Mode nuit</span> · Actualisé à {{ formatUpdatedAt(lastUpdated) }} · v{{ appVersion }}</span>
    </footer>

    <video ref="cameraPreview" class="camera-preview" aria-hidden="true" autoplay playsinline muted></video>

    <Transition name="veil">
      <button v-if="isDimmed" class="sleep-veil" type="button" aria-label="Réactiver l’écran" @click="wakeScreen('Réveil manuel')">
        <span class="sleep-mark">◌</span>
        <span>Veille active · toucher pour réveiller</span>
        <small>{{ lastWakeReason || 'Touchez pour réactiver' }}</small>
      </button>
    </Transition>
  </main>
</template>

<style scoped>
.app-shell { position: relative; width: 100%; height: 100dvh; min-height: 100svh; overflow: hidden; padding: max(.85rem, env(safe-area-inset-top)) max(1rem, env(safe-area-inset-right)) max(.75rem, env(safe-area-inset-bottom)) max(1rem, env(safe-area-inset-left)); color: var(--color-text); background: var(--color-background); transition: background .7s ease; }
.dashboard-glow { position: absolute; z-index: 0; top: -25rem; right: -15rem; width: 55rem; height: 55rem; border-radius: 50%; background: radial-gradient(circle, rgba(89, 182, 232, .18), transparent 68%); pointer-events: none; }
.topbar, .dashboard-grid, .forecast-section, .app-footer { position: relative; z-index: 1; width: 100%; max-width: 1440px; min-width: 0; margin-right: auto; margin-left: auto; }
.topbar { z-index: 20; display: flex; align-items: flex-start; justify-content: space-between; gap: 1rem; margin-bottom: clamp(1rem, 2vw, 1.75rem); }
.topbar > div:first-child { min-width: 0; }
h1 { margin: .15rem 0 .3rem; font-size: clamp(2rem, 4.5vw, 4rem); letter-spacing: -.055em; line-height: .96; }
.subtitle { margin: 0; color: var(--color-muted); font-size: clamp(.95rem, 1.4vw, 1.15rem); }
.actions-anchor { position: relative; flex: 0 0 auto; }
.actions-button { display: inline-flex; align-items: center; justify-content: center; gap: .45rem; min-height: 2.25rem; padding: .5rem .75rem; border: 1px solid var(--color-border); border-radius: .7rem; color: var(--color-text); background: rgba(255,255,255,.08); cursor: pointer; font-size: .85rem; font-weight: 800; }
.actions-button:hover { background: rgba(255,255,255,.14); }
.app-shell.is-night { --color-background: #030812; --color-surface: rgba(8, 21, 34, .9); --color-border: rgba(164, 205, 225, .2); --color-text: #e7f2f6; --color-muted: #9eb4bf; --color-accent: #8bdcff; }
.app-shell.is-night .dashboard-glow { opacity: .28; }
.update-callout { position: sticky; z-index: 10; bottom: 1rem; display: flex; align-items: center; justify-content: space-between; gap: 1rem; max-width: 1440px; margin: 1rem auto; border-color: rgba(114, 226, 190, .45); color: var(--color-text); }
.dashboard-grid { display: grid; grid-template-columns: minmax(0, 1.7fr) minmax(250px, .75fr); gap: .75rem; margin-bottom: clamp(1rem, 2vw, 1.75rem); }
.sun-card { display: flex; flex-direction: column; justify-content: space-between; min-height: 210px; }
.sun-times { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin: 1rem 0; }
.sun-times > div { display: grid; gap: .3rem; padding: 1rem; border-radius: 1rem; background: rgba(255,255,255,.07); }
.sun-symbol { color: #ffd166; font-size: 2.4rem; line-height: 1; }
.sun-symbol-evening { color: #ff9a76; }
.sun-times small { color: var(--color-muted); }
.sun-times strong { font-size: 1.55rem; }
.sun-caption { margin: 0; font-size: .8rem; }
.camera-preview { position: fixed; right: 0; bottom: 0; z-index: 2; width: 2px; height: 2px; opacity: .02; pointer-events: none; object-fit: cover; }
.app-footer { display: flex; justify-content: space-between; gap: 1rem; padding-top: .65rem; color: var(--color-muted); font-size: .72rem; }
.app-footer a { color: var(--color-accent); }
.sleep-veil { position: fixed; z-index: 50; inset: 0; display: grid; place-content: center; gap: .75rem; width: 100%; border: 0; color: #8b9aa5; background: #020508; cursor: pointer; font: inherit; letter-spacing: .04em; }
.sleep-veil small { color: #53616b; font-size: .75rem; }
.sleep-mark { color: #30414b; font-size: 3rem; line-height: 1; }
.veil-enter-active, .veil-leave-active { transition: opacity .8s ease; }
.veil-enter-from, .veil-leave-to { opacity: 0; }
@media (max-width: 860px) and (orientation: portrait) { .app-shell { padding-top: max(.7rem, env(safe-area-inset-top)); } .topbar { align-items: center; } .dashboard-grid { grid-template-columns: 1.25fr .75fr; } }
@media (max-height: 850px) and (orientation: landscape) { .app-shell { padding-top: max(.55rem, env(safe-area-inset-top)); padding-bottom: max(.45rem, env(safe-area-inset-bottom)); } .topbar { margin-bottom: .65rem; } h1 { font-size: clamp(1.7rem, 4vw, 2.8rem); } .dashboard-grid { margin-bottom: .75rem; } .sun-card { min-height: 190px; } }
@media (max-width: 600px) { .app-footer { flex-direction: column; gap: .25rem; } }
</style>
