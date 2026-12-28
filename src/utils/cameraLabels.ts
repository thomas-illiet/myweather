import type { CameraDiagnostics, CameraStatus } from '@/types'

export function cameraStatusLabel(status: CameraStatus): string {
  return {
    off: 'Caméra inactive · action requise',
    requesting: 'Autorisation caméra en cours…',
    ready: 'Caméra active · traitement local',
    unsupported: 'Caméra non disponible dans ce navigateur',
    insecure: 'Caméra bloquée · HTTPS requis',
    denied: 'Accès caméra refusé · mode test disponible',
    error: 'Caméra indisponible · mode test disponible',
  }[status]
}

export function cameraStatusHelp(
  status: CameraStatus,
  options: { diagnostics?: CameraDiagnostics; errorMessage?: string } = {},
): string {
  if (status === 'off') return 'Touchez « Activer la caméra » pour lancer la demande Safari.'
  if (status === 'requesting') return 'Répondez à la demande d’autorisation de Safari.'
  if (status === 'ready') return 'Les images sont analysées localement et ne sont jamais envoyées.'
  if (status === 'unsupported') {
    return options.diagnostics?.isStandalone
      ? 'L’API caméra n’est pas exposée dans cette PWA autonome. Ouvrez cette adresse dans Safari normal, puis réessayez.'
      : 'Ce navigateur ne propose pas getUserMedia dans ce contexte. Ouvrez la page dans Safari HTTPS, puis réessayez.'
  }
  if (status === 'insecure') return 'Cette page doit être ouverte en HTTPS (ou localhost) pour demander la caméra.'
  if (status === 'denied') return 'Autorisez la caméra dans Réglages Safari, ou utilisez le test manuel.'
  return options.errorMessage
    ? `Le navigateur a renvoyé : ${options.errorMessage}. Réessayez ou utilisez le test manuel.`
    : 'Une erreur navigateur empêche la caméra. Réessayez depuis un site HTTPS, ou utilisez le test manuel.'
}

export function cameraDiagnosticsLabel(diagnostics: CameraDiagnostics): string {
  const secure = diagnostics.isSecureContext ? 'HTTPS oui' : 'HTTPS non'
  const api = diagnostics.hasGetUserMedia
    ? 'API caméra oui'
    : diagnostics.hasMediaDevices ? 'mediaDevices oui · getUserMedia non' : 'API caméra absente'
  const mode = diagnostics.isStandalone ? 'PWA autonome' : 'Safari/navigateur'
  return `${secure} · ${api} · ${mode}`
}
