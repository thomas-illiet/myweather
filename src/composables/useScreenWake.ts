import { onMounted, onUnmounted, readonly, shallowRef, watch, type Ref } from 'vue'

import type { CameraDiagnostics, CameraStatus } from '@/types'
import { isMotionDetected, measureLuminanceDifference } from '@/utils/motion'

interface UseScreenWakeOptions {
  inactivitySeconds: Ref<number>
  cameraEnabled: Ref<boolean>
  videoElement: Readonly<Ref<HTMLVideoElement | null>>
  motionThreshold?: number
}

const SAMPLE_INTERVAL_MS = 450
const VIDEO_READY_TIMEOUT_MS = 5000

function readCameraDiagnostics(): CameraDiagnostics {
  const browserNavigator = typeof navigator === 'undefined' ? undefined : navigator
  const browserWindow = typeof window === 'undefined' ? undefined : window
  const mediaDevices = browserNavigator?.mediaDevices
  const standaloneNavigator = browserNavigator as (Navigator & { standalone?: boolean }) | undefined
  return {
    isSecureContext: browserWindow?.isSecureContext ?? false,
    hasMediaDevices: Boolean(mediaDevices),
    hasGetUserMedia: typeof mediaDevices?.getUserMedia === 'function',
    isStandalone: Boolean(
      browserWindow?.matchMedia?.('(display-mode: standalone)').matches || standaloneNavigator?.standalone,
    ),
  }
}

export function useScreenWake(options: UseScreenWakeOptions) {
  const isDimmed = shallowRef(false)
  const cameraStatus = shallowRef<CameraStatus>('off')
  const cameraDiagnostics = shallowRef<CameraDiagnostics>(readCameraDiagnostics())
  const cameraErrorMessage = shallowRef<string | null>(null)
  const lastMotionAt = shallowRef<Date | null>(null)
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
    if (
      !video
      || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA
      || video.videoWidth === 0
      || video.videoHeight === 0
      || cameraStatus.value !== 'ready'
    ) {
      motionTimer = setTimeout(inspectMotion, SAMPLE_INTERVAL_MS)
      return
    }
    motionCanvas ??= document.createElement('canvas')
    motionCanvas.width = 160
    motionCanvas.height = 90
    const context = motionCanvas.getContext('2d', { willReadFrequently: true })
    if (!context) {
      motionTimer = setTimeout(inspectMotion, SAMPLE_INTERVAL_MS)
      return
    }

    context.drawImage(video, 0, 0, motionCanvas.width, motionCanvas.height)
    const pixels = context.getImageData(0, 0, motionCanvas.width, motionCanvas.height).data
    const luminance = new Uint8ClampedArray(motionCanvas.width * motionCanvas.height)
    for (let index = 0, pixel = 0; index < pixels.length; index += 4, pixel += 1) {
      const value = Math.round(pixels[index] * 0.299 + pixels[index + 1] * 0.587 + pixels[index + 2] * 0.114)
      luminance[pixel] = value
    }

    if (previousFrame) {
      const measurement = measureLuminanceDifference(previousFrame, luminance)
      if (measurement && isMotionDetected(measurement, {
        averageDifference: options.motionThreshold ?? 4,
        changedPixelRatio: 0.04,
        strongAverageDifference: 10,
      })) {
        lastMotionAt.value = new Date()
        wakeScreen('Mouvement détecté par la caméra')
      }
    }
    previousFrame = luminance
    motionTimer = setTimeout(inspectMotion, SAMPLE_INTERVAL_MS)
  }

  function waitForVideoReady(video: HTMLVideoElement): Promise<void> {
    if (
      video.readyState >= HTMLMediaElement.HAVE_METADATA
      && video.videoWidth > 0
      && video.videoHeight > 0
    ) return Promise.resolve()

    return new Promise((resolve, reject) => {
      const timeout = window.setTimeout(() => {
        cleanup()
        reject(new Error('Le flux vidéo n’a pas fourni de dimensions'))
      }, VIDEO_READY_TIMEOUT_MS)
      const onReady = () => {
        if (video.videoWidth === 0 || video.videoHeight === 0) return
        cleanup()
        resolve()
      }
      const onError = () => {
        cleanup()
        reject(new Error('Le flux vidéo a signalé une erreur'))
      }
      const cleanup = () => {
        window.clearTimeout(timeout)
        video.removeEventListener('loadedmetadata', onReady)
        video.removeEventListener('canplay', onReady)
        video.removeEventListener('error', onError)
      }
      video.addEventListener('loadedmetadata', onReady)
      video.addEventListener('canplay', onReady)
      video.addEventListener('error', onError)
    })
  }

  async function startCamera() {
    cameraDiagnostics.value = readCameraDiagnostics()
    cameraErrorMessage.value = null
    lastMotionAt.value = null
    if (!cameraDiagnostics.value.isSecureContext) {
      cameraStatus.value = 'insecure'
      cameraErrorMessage.value = 'SecurityError: contexte non sécurisé (HTTPS requis)'
      return
    }
    if (!cameraDiagnostics.value.hasGetUserMedia) {
      cameraStatus.value = 'unsupported'
      cameraErrorMessage.value = 'NotSupportedError: navigator.mediaDevices.getUserMedia est absent dans ce contexte'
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
      await waitForVideoReady(video)
      cameraStatus.value = 'ready'
      inspectMotion()
    } catch (error) {
      const errorName = error instanceof Error && error.name ? error.name : 'UnknownError'
      const errorText = error instanceof Error && error.message ? `: ${error.message}` : ''
      cameraErrorMessage.value = `${errorName}${errorText}`
      stopCamera()
      if (errorName === 'NotAllowedError' || errorName === 'PermissionDeniedError') cameraStatus.value = 'denied'
      else if (errorName === 'SecurityError' || !cameraDiagnostics.value.isSecureContext) cameraStatus.value = 'insecure'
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
    cameraDiagnostics: readonly(cameraDiagnostics),
    cameraErrorMessage: readonly(cameraErrorMessage),
    lastMotionAt: readonly(lastMotionAt),
    lastWakeReason: readonly(lastWakeReason),
    wakeScreen,
    startCamera,
    stopCamera,
  }
}
