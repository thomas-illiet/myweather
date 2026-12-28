<script setup lang="ts">
import { computed, onMounted, onUnmounted, shallowRef, useTemplateRef, watch } from 'vue'

import ForecastStrip from '@/components/ForecastStrip.vue'
import SettingsPanel from '@/components/SettingsPanel.vue'
import WeatherCard from '@/components/WeatherCard.vue'
import { useScreenWake } from '@/composables/useScreenWake'
import { useNightMode } from '@/composables/useNightMode'
import { useTheme } from '@/composables/useTheme'
import { useWeather } from '@/composables/useWeather'
import { cameraDiagnosticsLabel, cameraStatusHelp, cameraStatusLabel } from '@/utils/cameraLabels'
import { formatTime, formatUpdatedAt } from '@/utils/formatters'
import type { NightMode, ThemeKey, ThemeMode } from '@/types'

const { snapshot, isLoading, errorMessage, lastUpdated, refresh } = useWeather()
const { mode: themeMode, manualTheme, activeThemeLabel, themeClass } = useTheme()
const sunrise = computed(() => snapshot.value?.daily[0]?.sunrise)
const sunset = computed(() => snapshot.value?.daily[0]?.sunset)
const { mode: nightMode, isNight } = useNightMode({ sunrise, sunset })
const cameraPreview = useTemplateRef<HTMLVideoElement>('cameraPreview')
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
const statusLabel = computed(() => {
  if (cameraStatus.value === 'ready' && motionReady.value) return `Détection locale active · veille ${inactivitySeconds.value} s`
  if (cameraStatus.value === 'ready') return `Caméra active · flux obtenu · veille ${inactivitySeconds.value} s`
  if (cameraStatus.value === 'requesting') return 'Autorisation caméra en cours…'
  return `Caméra inactive · veille tactile après ${inactivitySeconds.value} s`
})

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
})

onUnmounted(() => window.removeEventListener('myweather:sw-updated', onServiceWorkerUpdate))

function onServiceWorkerUpdate() {
  serviceWorkerUpdateAvailable.value = true
}

function reloadForUpdate() {
  window.location.reload()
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
    <div class="dashboard-glow" aria-hidden="true"></div>
    <header class="topbar">
      <div>
        <p class="eyebrow">Tableau de bord ambiant</p>
        <h1>{{ locationLabel }}</h1>
        <p class="subtitle">Une météo claire pour bien commencer la journée</p>
      </div>
      <div class="topbar-actions">
        <span class="status-pill"><span class="status-dot"></span>{{ statusLabel }}</span>
        <span class="version-badge">v{{ appVersion }}</span>
        <span class="theme-badge">{{ activeThemeLabel }}</span>
        <span v-if="isNight" class="night-badge">Mode nuit</span>
        <button class="button button-secondary" type="button" @click="showSettings = !showSettings">Réglages</button>
      </div>
    </header>

    <SettingsPanel
      v-if="showSettings"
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
      @update:theme-mode="themeMode = $event as ThemeMode"
      @update:manual-theme="manualTheme = $event as ThemeKey"
      :night-mode="nightMode"
      @update:night-mode="nightMode = $event as NightMode"
      @enable-camera="activateCamera"
      @restart-camera="restartCamera"
      @disable-camera="disableCamera"
      @update:inactivity-seconds="inactivitySeconds = $event"
      @test-wake="wakeScreen('Test manuel')"
      @close="showSettings = false"
    />

    <section v-if="cameraStatus !== 'ready' || !motionReady" class="camera-callout panel" aria-live="polite">
      <div>
        <p class="eyebrow">Veille et présence</p>
        <h2>{{ cameraStatus === 'ready' ? 'Caméra active · flux obtenu' : cameraStatusLabel(cameraStatus) }}</h2>
        <p>{{ cameraStatusHelp(cameraStatus, { diagnostics: cameraDiagnostics, errorMessage: cameraErrorMessage ?? undefined }) }} La veille tactile reste disponible après {{ inactivitySeconds }} secondes.</p>
        <p class="camera-diagnostics">{{ cameraDiagnosticsLabel(cameraDiagnostics) }}</p>
        <code v-if="cameraErrorMessage" class="camera-error">{{ cameraErrorMessage }}</code>
      </div>
      <div class="camera-callout-actions">
        <button v-if="cameraStatus === 'ready' && !motionReady" class="button button-primary" type="button" @click="restartCamera">Relancer la caméra</button>
        <button v-else-if="cameraStatus !== 'requesting'" class="button button-primary" type="button" @click="activateCamera">Activer la caméra</button>
        <button v-else class="button button-secondary" type="button" disabled>Autorisation en cours…</button>
        <a v-if="cameraStatus === 'unsupported'" class="button button-secondary" :href="browserUrl" target="_blank" rel="noreferrer">Ouvrir dans Safari</a>
        <button class="button button-secondary" type="button" @click="wakeScreen('Test manuel')">Tester le réveil</button>
      </div>
    </section>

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
      <span>Actualisé à {{ formatUpdatedAt(lastUpdated) }} · v{{ appVersion }}</span>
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
.app-shell { position: relative; min-height: 100svh; overflow: hidden; padding: max(1.25rem, env(safe-area-inset-top)) max(1.25rem, env(safe-area-inset-right)) max(1.25rem, env(safe-area-inset-bottom)) max(1.25rem, env(safe-area-inset-left)); color: var(--color-text); background: var(--color-background); transition: background .7s ease; }
.dashboard-glow { position: absolute; z-index: 0; top: -25rem; right: -15rem; width: 55rem; height: 55rem; border-radius: 50%; background: radial-gradient(circle, rgba(89, 182, 232, .18), transparent 68%); pointer-events: none; }
.topbar, .dashboard-grid, .forecast-section, .app-footer { position: relative; z-index: 1; width: 100%; max-width: 1440px; min-width: 0; margin-right: auto; margin-left: auto; }
.topbar { display: flex; align-items: flex-start; justify-content: space-between; gap: 2rem; margin-bottom: clamp(1.75rem, 4vw, 3.5rem); }
.topbar > div:first-child { min-width: 0; }
h1 { margin: .2rem 0 .45rem; font-size: clamp(2.2rem, 5vw, 4.7rem); letter-spacing: -.055em; line-height: .96; }
.subtitle { margin: 0; color: var(--color-muted); font-size: clamp(.95rem, 1.4vw, 1.15rem); }
.topbar-actions { display: flex; align-items: center; justify-content: flex-end; gap: .75rem; min-width: 0; padding-top: .5rem; }
.status-pill { display: inline-flex; align-items: center; gap: .5rem; padding: .6rem .8rem; border: 1px solid var(--color-border); border-radius: 999px; color: var(--color-muted); font-size: .78rem; white-space: nowrap; }
.status-dot { width: .5rem; height: .5rem; border-radius: 50%; background: var(--color-accent); box-shadow: 0 0 .75rem var(--color-accent); }
.version-badge { display: inline-flex; align-items: center; min-height: 2.5rem; padding: .45rem .65rem; border: 1px solid rgba(114, 226, 190, .35); border-radius: .7rem; color: var(--color-accent); background: rgba(114, 226, 190, .08); font-size: .78rem; font-weight: 800; }
.theme-badge { display: inline-flex; align-items: center; min-height: 2.5rem; padding: .45rem .65rem; border: 1px solid var(--color-border); border-radius: .7rem; color: var(--color-muted); background: rgba(0,0,0,.12); font-size: .75rem; white-space: nowrap; }
.night-badge { display: inline-flex; align-items: center; min-height: 2.5rem; padding: .45rem .65rem; border: 1px solid rgba(139, 227, 255, .35); border-radius: .7rem; color: #bdefff; background: rgba(9, 20, 36, .55); font-size: .75rem; font-weight: 700; white-space: nowrap; }
.app-shell.is-night { --color-background: #030812; --color-surface: rgba(8, 21, 34, .9); --color-border: rgba(164, 205, 225, .2); --color-text: #e7f2f6; --color-muted: #9eb4bf; --color-accent: #8bdcff; }
.app-shell.is-night .dashboard-glow { opacity: .28; }
.camera-callout { display: flex; align-items: center; justify-content: space-between; gap: 1.5rem; width: 100%; max-width: 1440px; margin: -1.5rem auto 1.5rem; }
.camera-callout h2 { margin: .2rem 0 .35rem; font-size: 1.15rem; }
.camera-callout p:not(.eyebrow) { max-width: 760px; margin: 0; color: var(--color-muted); line-height: 1.5; }
.camera-callout-actions { display: flex; flex-wrap: wrap; gap: .6rem; }
.update-callout { position: sticky; z-index: 10; bottom: 1rem; display: flex; align-items: center; justify-content: space-between; gap: 1rem; max-width: 1440px; margin: 1rem auto; border-color: rgba(114, 226, 190, .45); color: var(--color-text); }
.dashboard-grid { display: grid; grid-template-columns: minmax(0, 1.7fr) minmax(290px, .75fr); gap: 1rem; margin-bottom: clamp(2rem, 5vw, 4rem); }
.sun-card { display: flex; flex-direction: column; justify-content: space-between; min-height: 270px; }
.sun-times { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin: 1rem 0; }
.sun-times > div { display: grid; gap: .3rem; padding: 1rem; border-radius: 1rem; background: rgba(255,255,255,.07); }
.sun-symbol { color: #ffd166; font-size: 2.4rem; line-height: 1; }
.sun-symbol-evening { color: #ff9a76; }
.sun-times small { color: var(--color-muted); }
.sun-times strong { font-size: 1.55rem; }
.sun-caption { margin: 0; font-size: .8rem; }
.camera-preview { position: fixed; right: 0; bottom: 0; z-index: 2; width: 2px; height: 2px; opacity: .02; pointer-events: none; object-fit: cover; }
.app-footer { display: flex; justify-content: space-between; gap: 1rem; padding-top: 1.2rem; color: var(--color-muted); font-size: .78rem; }
.app-footer a { color: var(--color-accent); }
.sleep-veil { position: fixed; z-index: 50; inset: 0; display: grid; place-content: center; gap: .75rem; width: 100%; border: 0; color: #8b9aa5; background: #020508; cursor: pointer; font: inherit; letter-spacing: .04em; }
.sleep-veil small { color: #53616b; font-size: .75rem; }
.sleep-mark { color: #30414b; font-size: 3rem; line-height: 1; }
.veil-enter-active, .veil-leave-active { transition: opacity .8s ease; }
.veil-enter-from, .veil-leave-to { opacity: 0; }
@media (max-width: 860px) and (orientation: portrait), (max-width: 760px) { .topbar { flex-direction: column; gap: 1rem; } .topbar-actions { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); width: 100%; gap: .55rem; padding-top: 0; } .topbar-actions > * { min-width: 0; width: 100%; } .topbar-actions .status-pill { grid-column: 1 / -1; justify-content: center; overflow: hidden; text-overflow: ellipsis; } .topbar-actions .version-badge, .topbar-actions .theme-badge, .topbar-actions .night-badge { justify-content: center; overflow: hidden; text-overflow: ellipsis; } .dashboard-grid { grid-template-columns: 1fr; } }
@media (max-width: 760px) { .camera-callout { align-items: stretch; flex-direction: column; margin-top: -1rem; } .camera-callout-actions { display: grid; grid-template-columns: 1fr 1fr; } }
@media (max-width: 450px) { .app-shell { padding: max(1rem, env(safe-area-inset-top)) max(1rem, env(safe-area-inset-right)) max(1rem, env(safe-area-inset-bottom)) max(1rem, env(safe-area-inset-left)); } .status-pill { max-width: none; } .app-footer { flex-direction: column; } .theme-badge, .night-badge { display: none; } }
</style>
