<script setup lang="ts">
import type { CameraStatus } from '@/types'

defineProps<{
  cameraEnabled: boolean
  cameraStatus: CameraStatus
  inactivitySeconds: number
}>()

const emit = defineEmits<{
  'update:cameraEnabled': [value: boolean]
  'update:inactivitySeconds': [value: number]
  'test-wake': []
  close: []
}>()

function cameraStatusLabel(status: CameraStatus): string {
  return {
    off: 'Caméra désactivée',
    requesting: 'Autorisation en cours…',
    ready: 'Caméra active · traitement local',
    unsupported: 'Caméra non disponible dans ce navigateur',
    denied: 'Accès refusé · utilisez le mode test',
    error: 'Caméra indisponible · utilisez le mode test',
  }[status]
}
</script>

<template>
  <aside class="settings panel" aria-labelledby="settings-title">
    <div class="section-heading">
      <div><p class="eyebrow">Réglages</p><h2 id="settings-title">Veille de l’écran</h2></div>
      <button class="icon-button" type="button" aria-label="Fermer les réglages" @click="emit('close')">×</button>
    </div>
    <p class="settings-intro">La page assombrit l’affichage après une période sans activité. Elle ne peut pas éteindre le rétroéclairage réel de l’iPad.</p>
    <label class="toggle-row">
      <span><strong>Détection caméra</strong><small>{{ cameraStatusLabel(cameraStatus) }}</small></span>
      <input :checked="cameraEnabled" type="checkbox" @change="emit('update:cameraEnabled', ($event.target as HTMLInputElement).checked)" />
    </label>
    <label class="field-row" for="inactivity-delay">
      <span><strong>Délai avant veille</strong><small>{{ inactivitySeconds }} secondes</small></span>
      <input id="inactivity-delay" :value="inactivitySeconds" type="range" min="10" max="600" step="10" @input="emit('update:inactivitySeconds', Number(($event.target as HTMLInputElement).value))" />
    </label>
    <button class="button button-primary full-width" type="button" @click="emit('test-wake')">Tester le réveil</button>
    <p class="settings-note">La caméra est facultative. Les images restent dans la page, ne sont ni enregistrées ni envoyées.</p>
  </aside>
</template>

<style scoped>
.settings { position: absolute; z-index: 20; top: 5rem; right: 1.25rem; width: min(390px, calc(100vw - 2.5rem)); padding: 1.25rem; box-shadow: 0 1.5rem 4rem rgba(0,0,0,.35); }
.settings-intro, .settings-note { color: var(--color-muted); font-size: .9rem; line-height: 1.5; }
.toggle-row, .field-row { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 1rem 0; border-top: 1px solid var(--color-border); }
.toggle-row span, .field-row span { display: grid; gap: .25rem; }
.toggle-row small, .field-row small { color: var(--color-muted); }
.toggle-row input { width: 3.2rem; height: 1.7rem; accent-color: var(--color-accent); }
.field-row { align-items: start; }
.field-row input { width: 45%; margin-top: .35rem; accent-color: var(--color-accent); }
.icon-button { border: 0; color: var(--color-muted); background: transparent; cursor: pointer; font-size: 2rem; line-height: 1; }
.full-width { width: 100%; }
</style>
