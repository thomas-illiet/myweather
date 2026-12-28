<script setup lang="ts">
import type { CameraDiagnostics, CameraStatus, MotionMetrics, NightMode, ThemeKey, ThemeMode } from '@/types'
import { cameraDiagnosticsLabel, cameraStatusHelp, cameraStatusLabel } from '@/utils/cameraLabels'
import { formatUpdatedAt } from '@/utils/formatters'
import { THEME_OPTIONS } from '@/utils/themes'

defineProps<{
  cameraStatus: CameraStatus
  cameraDiagnostics: CameraDiagnostics
  cameraErrorMessage: string | null
  browserUrl: string
  lastMotionAt: Date | null
  motionReady: boolean
  motionMetrics: MotionMetrics | null
  themeMode: ThemeMode
  manualTheme: ThemeKey
  nightMode: NightMode
  inactivitySeconds: number
  decorationsEnabled: boolean
}>()

const emit = defineEmits<{
  'enable-camera': []
  'restart-camera': []
  'disable-camera': []
  'update:inactivitySeconds': [value: number]
  'update:themeMode': [value: ThemeMode]
  'update:manualTheme': [value: ThemeKey]
  'update:nightMode': [value: NightMode]
  'update:decorationsEnabled': [value: boolean]
  'refresh-weather': []
  'test-wake': []
  close: []
}>()

</script>

<template>
  <aside class="settings panel" role="dialog" aria-labelledby="settings-title">
    <div class="section-heading">
      <div><p class="eyebrow">Réglages</p><h2 id="settings-title">Veille de l’écran</h2></div>
      <button class="icon-button" type="button" aria-label="Fermer les réglages" @click="emit('close')">×</button>
    </div>
    <p class="settings-intro">La page assombrit l’affichage après une période sans activité. Elle ne peut pas éteindre le rétroéclairage réel de l’iPad.</p>
    <div class="camera-control">
      <div class="camera-control-copy">
        <strong>Détection caméra</strong>
        <small>{{ cameraStatusLabel(cameraStatus) }}</small>
        <small>{{ cameraStatusHelp(cameraStatus, { diagnostics: cameraDiagnostics, errorMessage: cameraErrorMessage ?? undefined }) }}</small>
        <small class="camera-diagnostics">{{ cameraDiagnosticsLabel(cameraDiagnostics) }}</small>
        <small v-if="cameraStatus === 'ready'" class="camera-diagnostics">{{ motionReady ? 'Analyse vidéo active' : 'Flux obtenu · première frame en attente' }} · dernier mouvement : {{ lastMotionAt ? formatUpdatedAt(lastMotionAt) : 'aucun' }}</small>
        <small v-if="cameraStatus === 'ready' && motionMetrics" class="camera-diagnostics">Métriques locales : Δ {{ motionMetrics.averageDifference.toFixed(1) }} · zones {{ Math.round(motionMetrics.changedPixelRatio * 100) }} % · bruit {{ motionMetrics.noiseFloor.toFixed(1) }}</small>
        <code v-if="cameraErrorMessage" class="camera-error">{{ cameraErrorMessage }}</code>
      </div>
      <button v-if="cameraStatus === 'ready' && !motionReady" class="button button-primary full-width" type="button" @click="emit('restart-camera')">Relancer la caméra</button>
      <button v-else-if="cameraStatus !== 'ready' && cameraStatus !== 'requesting'" class="button button-primary full-width" type="button" @click="emit('enable-camera')">Activer la caméra</button>
      <button v-else-if="cameraStatus === 'requesting'" class="button button-secondary full-width" type="button" disabled>Autorisation en cours…</button>
      <button v-else class="button button-secondary full-width" type="button" @click="emit('disable-camera')">Désactiver la caméra</button>
      <a v-if="cameraStatus === 'unsupported'" class="button button-secondary full-width" :href="browserUrl" target="_blank" rel="noreferrer">Ouvrir cette adresse dans Safari</a>
    </div>
    <label class="field-row" for="inactivity-delay">
      <span><strong>Délai avant veille</strong><small>{{ inactivitySeconds }} secondes</small></span>
      <input id="inactivity-delay" :value="inactivitySeconds" type="range" min="30" max="600" step="30" @input="emit('update:inactivitySeconds', Number(($event.target as HTMLInputElement).value))" />
    </label>
    <div class="theme-control">
      <label for="theme-mode"><strong>Ambiance visuelle</strong><small>Indépendante de la météo et de la caméra</small></label>
      <select id="theme-mode" :value="themeMode" @change="emit('update:themeMode', ($event.target as HTMLSelectElement).value as ThemeMode)">
        <option value="manual">Choisir manuellement</option>
        <option value="automatic">Automatique selon la date</option>
      </select>
      <select v-if="themeMode === 'manual'" id="manual-theme" :value="manualTheme" aria-label="Thème manuel" @change="emit('update:manualTheme', ($event.target as HTMLSelectElement).value as ThemeKey)">
        <option v-for="theme in THEME_OPTIONS" :key="theme.key" :value="theme.key">{{ theme.symbol }} {{ theme.label }}</option>
      </select>
    </div>
    <div class="theme-control">
      <label for="night-mode"><strong>Mode jour / nuit</strong><small>Assombrit l’interface sans couper la caméra ni la veille présence</small></label>
      <select id="night-mode" :value="nightMode" @change="emit('update:nightMode', ($event.target as HTMLSelectElement).value as NightMode)">
        <option value="automatic">Automatique · lever/coucher</option>
        <option value="light">Clair</option>
        <option value="dark">Sombre</option>
      </select>
    </div>
    <label class="decorations-toggle" for="decorations-enabled">
      <span><strong>Décorations animées</strong><small>Flocons, fleurs, feuilles ou confettis selon le thème</small></span>
      <input id="decorations-enabled" type="checkbox" :checked="decorationsEnabled" @change="emit('update:decorationsEnabled', ($event.target as HTMLInputElement).checked)" />
    </label>
    <div class="menu-actions">
      <button class="button button-secondary full-width" type="button" @click="emit('refresh-weather')">Actualiser la météo</button>
      <button class="button button-primary full-width" type="button" @click="emit('test-wake')">Tester le réveil tactile</button>
    </div>
    <p class="settings-note">La caméra est facultative. Les images restent dans la page, ne sont ni enregistrées ni envoyées.</p>
  </aside>
</template>

<style scoped>
.settings { position: fixed; z-index: 100; top: max(5rem, calc(env(safe-area-inset-top) + 4rem)); right: max(1rem, env(safe-area-inset-right)); width: min(390px, calc(100vw - env(safe-area-inset-left) - env(safe-area-inset-right) - 2rem)); max-height: calc(100dvh - env(safe-area-inset-top) - 6rem); overflow: auto; padding: 1.25rem; box-shadow: 0 1.5rem 4rem rgba(0,0,0,.35); }
.settings-intro, .settings-note { color: var(--color-muted); font-size: .9rem; line-height: 1.5; }
.camera-control, .field-row { display: grid; gap: .75rem; padding: 1rem 0; border-top: 1px solid var(--color-border); }
.camera-control-copy { display: grid; gap: .25rem; }
.camera-control-copy small, .field-row small { color: var(--color-muted); }
.camera-diagnostics { font-size: .72rem; }
.camera-error { overflow-wrap: anywhere; color: #ffb4a2; font-size: .72rem; white-space: normal; }
.field-row { align-items: start; }
.field-row input { width: 45%; margin-top: .35rem; accent-color: var(--color-accent); }
.theme-control { display: grid; gap: .55rem; padding: 1rem 0; border-top: 1px solid var(--color-border); }
.theme-control label { display: grid; gap: .25rem; }
.theme-control label small { color: var(--color-muted); }
.theme-control select { width: 100%; padding: .65rem .7rem; border: 1px solid var(--color-border); border-radius: .65rem; color: var(--color-text); background: rgba(0,0,0,.2); }
.icon-button { border: 0; color: var(--color-muted); background: transparent; cursor: pointer; font-size: 2rem; line-height: 1; }
.full-width { width: 100%; }
.decorations-toggle { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 1rem 0; border-top: 1px solid var(--color-border); }
.decorations-toggle span { display: grid; gap: .25rem; }
.decorations-toggle small { color: var(--color-muted); }
.decorations-toggle input { width: 1.35rem; height: 1.35rem; accent-color: var(--color-accent); }
.menu-actions { display: grid; gap: .55rem; padding-top: 1rem; }
@media (max-width: 860px) and (orientation: portrait) {
  .settings { right: max(.75rem, env(safe-area-inset-right)); left: max(.75rem, env(safe-area-inset-left)); width: auto; max-height: calc(100svh - env(safe-area-inset-top) - 5.5rem); }
}
</style>
