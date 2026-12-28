import { onMounted, onUnmounted, readonly, shallowRef, watch, type Ref } from 'vue'

import type { CameraStatus } from '@/types'

interface UseScreenWakeOptions {
  inactivitySeconds: Ref<number>
  cameraEnabled: Ref<boolean>
  videoElement: Readonly<Ref<HTMLVideoElement | null>>
  motionThreshold?: number
}

const SAMPLE_INTERVAL_MS = 450

export function useScreenWake(options: UseScreenWakeOptions) {
  const isDimmed = shallowRef(false)
  const cameraStatus = shallowRef<CameraStatus>('off')
  const lastWakeReason = shallowRef('')
  let inactivityTimer: ReturnType<typeof setTimeout> | undefined
  let motionTimer: ReturnType<typeof setTimeout> | undefined
  let stream: MediaStream | undefined
  let previousFrame: Uint8ClampedArray | undefined
  let motionCanvas: HTMLCanvasElement | undefined

  function clearInactivityTimer() {
    if (inactivityTimer) clearTimeout(inactivityTimer)
  }

  function scheduleDim() {
    clearInactivityTimer()
    inactivityTimer = setTimeout(() => {
      isDimmed.value = true
      lastWakeReason.value = 'Veille après inactivité'
    }, Math.max(30, options.inactivitySeconds.value) * 1000)
  }

  function wakeScreen(reason = 'Activité détectée') {
    isDimmed.value = false
    lastWakeReason.value = reason
    scheduleDim()
  }

  function onActivity() {
    if (isDimmed.value) wakeScreen('Interaction')
    else scheduleDim()
  }

  function stopMotionLoop() {
    if (motionTimer) clearTimeout(motionTimer)
    motionTimer = undefined
    previousFrame = undefined
  }

  function stopCamera() {
    stopMotionLoop()
    stream?.getTracks().forEach((track) => track.stop())
    stream = undefined
    if (options.videoElement.value) options.videoElement.value.srcObject = null
    cameraStatus.value = 'off'
  }

  function inspectMotion() {
    const video = options.videoElement.value
    if (!video || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || cameraStatus.value !== 'ready') {
      motionTimer = setTimeout(inspectMotion, SAMPLE_INTERVAL_MS)
      return
    }
    motionCanvas ??= document.createElement('canvas')
    motionCanvas.width = 160
    motionCanvas.height = 90
    const context = motionCanvas.getContext('2d', { willReadFrequently: true })
    if (!context) return

    context.drawImage(video, 0, 0, motionCanvas.width, motionCanvas.height)
    const pixels = context.getImageData(0, 0, motionCanvas.width, motionCanvas.height).data
    const luminance = new Uint8ClampedArray(motionCanvas.width * motionCanvas.height)
    let difference = 0
    for (let index = 0, pixel = 0; index < pixels.length; index += 4, pixel += 1) {
      const value = Math.round(pixels[index] * 0.299 + pixels[index + 1] * 0.587 + pixels[index + 2] * 0.114)
      luminance[pixel] = value
      if (previousFrame) difference += Math.abs(value - previousFrame[pixel])
    }

    if (previousFrame) {
      const averageDifference = difference / luminance.length
      if (averageDifference >= (options.motionThreshold ?? 16)) wakeScreen('Mouvement détecté par la caméra')
    }
    previousFrame = luminance
    motionTimer = setTimeout(inspectMotion, SAMPLE_INTERVAL_MS)
  }

  async function startCamera() {
    if (!navigator.mediaDevices?.getUserMedia) {
      cameraStatus.value = 'unsupported'
      return
    }

    stopCamera()
    cameraStatus.value = 'requesting'
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 320 }, height: { ideal: 180 } },
      })
      const video = options.videoElement.value
      if (!video) throw new Error('Aperçu caméra indisponible')
      video.srcObject = stream
      video.muted = true
      await video.play()
      cameraStatus.value = 'ready'
      inspectMotion()
    } catch (error) {
      stopCamera()
      if (error instanceof DOMException && error.name === 'NotAllowedError') cameraStatus.value = 'denied'
      else cameraStatus.value = 'error'
    }
  }

  // Camera activation is intentionally explicit: Safari/iPadOS is more reliable
  // when getUserMedia starts directly from the user's click handler.
  watch(options.cameraEnabled, (enabled) => {
    if (!enabled) stopCamera()
  })
  watch(options.inactivitySeconds, scheduleDim)

  onMounted(() => {
    window.addEventListener('pointerdown', onActivity, { passive: true })
    window.addEventListener('touchstart', onActivity, { passive: true })
    window.addEventListener('keydown', onActivity)
    scheduleDim()
  })

  onUnmounted(() => {
    window.removeEventListener('pointerdown', onActivity)
    window.removeEventListener('touchstart', onActivity)
    window.removeEventListener('keydown', onActivity)
    clearInactivityTimer()
    stopCamera()
  })

  return {
    isDimmed: readonly(isDimmed),
    cameraStatus: readonly(cameraStatus),
    lastWakeReason: readonly(lastWakeReason),
    wakeScreen,
    startCamera,
    stopCamera,
  }
}
