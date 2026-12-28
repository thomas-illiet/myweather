import type { CameraStatus } from '@/types'

export function cameraStatusLabel(status: CameraStatus): string {
  return {
    off: 'Caméra inactive · action requise',
    requesting: 'Autorisation caméra en cours…',
    ready: 'Caméra active · traitement local',
    unsupported: 'Caméra non disponible dans ce navigateur',
    denied: 'Accès caméra refusé · mode test disponible',
    error: 'Caméra indisponible · mode test disponible',
  }[status]
}

export function cameraStatusHelp(status: CameraStatus): string {
  if (status === 'off') return 'Touchez « Activer la caméra » pour lancer la demande Safari.'
  if (status === 'requesting') return 'Répondez à la demande d’autorisation de Safari.'
  if (status === 'ready') return 'Les images sont analysées localement et ne sont jamais envoyées.'
  if (status === 'unsupported') return 'Utilisez le test manuel : ce navigateur ne propose pas getUserMedia.'
  if (status === 'denied') return 'Autorisez la caméra dans Réglages Safari, ou utilisez le test manuel.'
  return 'Réessayez depuis un site HTTPS, ou utilisez le test manuel.'
}
