import { describe, expect, it } from 'vitest'

import { cameraStatusHelp, cameraStatusLabel } from './cameraLabels'

describe('état de la caméra', () => {
  it('explique l’action initiale explicite', () => {
    expect(cameraStatusLabel('off')).toContain('action requise')
    expect(cameraStatusHelp('off')).toContain('Activer la caméra')
  })

  it('propose une alternative claire après un refus', () => {
    expect(cameraStatusLabel('denied')).toContain('mode test')
    expect(cameraStatusHelp('denied')).toContain('test manuel')
  })

  it('distingue une PWA autonome sans API caméra', () => {
    expect(cameraStatusHelp('unsupported', { diagnostics: {
      isSecureContext: true,
      hasMediaDevices: false,
      hasGetUserMedia: false,
      isStandalone: true,
    } })).toContain('PWA autonome')
  })
})
