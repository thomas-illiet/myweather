import { describe, expect, it, vi } from 'vitest'

import { waitForVideoReadiness } from './videoReadiness'

class FakeVideo {
  readyState = 0
  videoWidth = 0
  videoHeight = 0
  private listeners = new Map<string, Set<() => void>>()

  addEventListener(type: string, listener: () => void) {
    const listeners = this.listeners.get(type) ?? new Set<() => void>()
    listeners.add(listener)
    this.listeners.set(type, listeners)
  }

  removeEventListener(type: string, listener: () => void) {
    this.listeners.get(type)?.delete(listener)
  }

  emit(type: string) {
    this.listeners.get(type)?.forEach((listener) => listener())
  }
}

describe('attente bornée du flux vidéo', () => {
  it('devient prête dès que metadata et dimensions sont disponibles', async () => {
    const video = new FakeVideo()
    const readiness = waitForVideoReadiness(video, 100)
    video.readyState = 1
    video.videoWidth = 320
    video.videoHeight = 180
    video.emit('loadedmetadata')
    await expect(readiness).resolves.toBe(true)
  })

  it('sort en échec borné sans bloquer indéfiniment l’état caméra', async () => {
    vi.useFakeTimers()
    const video = new FakeVideo()
    const readiness = waitForVideoReadiness(video, 50)
    vi.advanceTimersByTime(50)
    await expect(readiness).resolves.toBe(false)
    vi.useRealTimers()
  })
})
