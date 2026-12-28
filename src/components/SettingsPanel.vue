<script setup lang="ts">
import type { CameraDiagnostics, CameraStatus, MotionMetrics } from '@/types'
import { cameraDiagnosticsLabel, cameraStatusHelp, cameraStatusLabel } from '@/utils/cameraLabels'
import { formatUpdatedAt } from '@/utils/formatters'

defineProps<{
  cameraStatus: CameraStatus
  cameraDiagnostics: CameraDiagnostics
  cameraErrorMessage: string | null
  browserUrl: string
  lastMotionAt: Date | null
  motionReady: boolean
  motionMetrics: MotionMetrics | null
  inactivitySeconds: number
}>()

const emit = defineEmits<{
  'enable-camera': []
  'disable-camera': []
  'update:inactivitySeconds': [value: number]
  'test-wake': []
  close: []
}>()

</script>

<template>
  <aside class="settings panel" aria-labelledby="settings-title">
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
      <button v-if="cameraStatus !== 'ready' && cameraStatus !== 'requesting'" class="button button-primary full-width" type="button" @click="emit('enable-camera')">Activer la caméra</button>
      <button v-else-if="cameraStatus === 'requesting'" class="button button-secondary full-width" type="button" disabled>Autorisation en cours…</button>
      <button v-else class="button button-secondary full-width" type="button" @click="emit('disable-camera')">Désactiver la caméra</button>
      <a v-if="cameraStatus === 'unsupported'" class="button button-secondary full-width" :href="browserUrl" target="_blank" rel="noreferrer">Ouvrir cette adresse dans Safari</a>
    </div>
    <label class="field-row" for="inactivity-delay">
      <span><strong>Délai avant veille</strong><small>{{ inactivitySeconds }} secondes</small></span>
      <input id="inactivity-delay" :value="inactivitySeconds" type="range" min="30" max="600" step="30" @input="emit('update:inactivitySeconds', Number(($event.target as HTMLInputElement).value))" />
    </label>
    <button class="button button-primary full-width" type="button" @click="emit('test-wake')">Tester le réveil</button>
    <p class="settings-note">La caméra est facultative. Les images restent dans la page, ne sont ni enregistrées ni envoyées.</p>
  </aside>
</template>

<style scoped>
.settings { position: absolute; z-index: 20; top: 5rem; right: 1.25rem; width: min(390px, calc(100vw - 2.5rem)); padding: 1.25rem; box-shadow: 0 1.5rem 4rem rgba(0,0,0,.35); }
.settings-intro, .settings-note { color: var(--color-muted); font-size: .9rem; line-height: 1.5; }
.camera-control, .field-row { display: grid; gap: .75rem; padding: 1rem 0; border-top: 1px solid var(--color-border); }
.camera-control-copy { display: grid; gap: .25rem; }
.camera-control-copy small, .field-row small { color: var(--color-muted); }
.camera-diagnostics { font-size: .72rem; }
.camera-error { overflow-wrap: anywhere; color: #ffb4a2; font-size: .72rem; white-space: normal; }
.field-row { align-items: start; }
.field-row input { width: 45%; margin-top: .35rem; accent-color: var(--color-accent); }
.icon-button { border: 0; color: var(--color-muted); background: transparent; cursor: pointer; font-size: 2rem; line-height: 1; }
.full-width { width: 100%; }
</style>
