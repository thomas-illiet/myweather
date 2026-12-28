import { onMounted, onUnmounted, readonly, shallowRef, watch, type Ref } from 'vue'

import type { CameraDiagnostics, CameraStatus, MotionMetrics } from '@/types'
import { isMotionDetected, measureLuminanceDifference } from '@/utils/motion'
import { waitForVideoReadiness } from '@/utils/videoReadiness'

interface UseScreenWakeOptions {
  inactivitySeconds: Ref<number>
  cameraEnabled: Ref<boolean>
  videoElement: Readonly<Ref<HTMLVideoElement | null>>
  motionThreshold?: number
}

const SAMPLE_INTERVAL_MS = 450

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
  const motionReady = shallowRef(false)
  const motionMetrics = shallowRef<MotionMetrics | null>(null)
  const lastWakeReason = shallowRef('')
  let inactivityTimer: ReturnType<typeof setTimeout> | undefined
  let motionTimer: ReturnType<typeof setTimeout> | undefined
  let stream: MediaStream | undefined
  let previousFrame: Uint8ClampedArray | undefined
  let sleepReferenceFrame: Uint8ClampedArray | undefined
  let noiseFloor = 0
  let motionCanvas: HTMLCanvasElement | undefined

  function clearInactivityTimer() {
    if (inactivityTimer) clearTimeout(inactivityTimer)
  }

  function scheduleDim() {
    clearInactivityTimer()
    inactivityTimer = setTimeout(() => {
      sleepReferenceFrame = previousFrame?.slice()
      isDimmed.value = true
      lastWakeReason.value = 'Veille après inactivité'
    }, Math.max(30, options.inactivitySeconds.value) * 1000)
  }

  function wakeScreen(reason = 'Activité détectée') {
    isDimmed.value = false
    sleepReferenceFrame = undefined
    previousFrame = undefined
    motionReady.value = false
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
    sleepReferenceFrame = undefined
    motionReady.value = false
    motionMetrics.value = null
    noiseFloor = 0
  }

  function stopCamera() {
    stopMotionLoop()
    stream?.getTracks().forEach((track) => track.stop())
    stream = undefined
    if (options.videoElement.value) options.videoElement.value.srcObject = null
    cameraStatus.value = 'off'
  }

  function captureLuminanceFrame(video: HTMLVideoElement): Uint8ClampedArray | null {
    if (
      video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA
      || video.videoWidth === 0
      || video.videoHeight === 0
      || cameraStatus.value !== 'ready'
    ) return null

    motionCanvas ??= document.createElement('canvas')
    motionCanvas.width = 160
    motionCanvas.height = 90
    const context = motionCanvas.getContext('2d', { willReadFrequently: true })
    if (!context) return null

    context.drawImage(video, 0, 0, motionCanvas.width, motionCanvas.height)
    const pixels = context.getImageData(0, 0, motionCanvas.width, motionCanvas.height).data
    const luminance = new Uint8ClampedArray(motionCanvas.width * motionCanvas.height)
    for (let index = 0, pixel = 0; index < pixels.length; index += 4, pixel += 1) {
      luminance[pixel] = Math.round(pixels[index] * 0.299 + pixels[index + 1] * 0.587 + pixels[index + 2] * 0.114)
    }
    return luminance
  }

  function videoDiagnostic(video: HTMLVideoElement, mediaStream: MediaStream, playbackError: string | null): string {
    const track = mediaStream.getVideoTracks()[0]
    const currentTime = Number.isFinite(video.currentTime) ? video.currentTime.toFixed(2) : 'NaN'
    return `VideoReadinessTimeout: readyState ${video.readyState}, paused ${video.paused}, currentTime ${currentTime}, track ${track?.readyState ?? 'unknown'}${playbackError ? `, ${playbackError}` : ''}`
  }

  async function makeVideoReady(video: HTMLVideoElement, mediaStream: MediaStream): Promise<{ ready: boolean; playbackError: string | null }> {
    let playbackError: string | null = null
    const playVideo = () => {
      try {
        void video.play().catch((error: unknown) => {
          const errorName = error instanceof Error && error.name ? error.name : 'PlaybackError'
          const errorText = error instanceof Error && error.message ? `: ${error.message}` : ''
          playbackError = `${errorName}${errorText}`
        })
      } catch (error) {
        playbackError = error instanceof Error ? `${error.name}: ${error.message}` : 'PlaybackError'
      }
    }

    playVideo()
    if (await waitForVideoReadiness(video)) return { ready: true, playbackError: null }

    // Safari can expose metadata while the original attachment never advances
    // to current data. Reattach the same live stream and retry playback once.
    video.srcObject = null
    await Promise.resolve()
    video.srcObject = mediaStream
    video.muted = true
    video.autoplay = true
    video.playsInline = true
    video.setAttribute('webkit-playsinline', '')
    playVideo()
    return { ready: await waitForVideoReadiness(video), playbackError }
  }

  function inspectMotion() {
    const video = options.videoElement.value
    if (!video) {
      motionTimer = setTimeout(inspectMotion, SAMPLE_INTERVAL_MS)
      return
    }
    const luminance = captureLuminanceFrame(video)
    if (!luminance) {
      motionTimer = setTimeout(inspectMotion, SAMPLE_INTERVAL_MS)
      return
    }

    const referenceFrame = isDimmed.value ? sleepReferenceFrame : previousFrame
    if (referenceFrame) {
      const measurement = measureLuminanceDifference(referenceFrame, luminance, 4)
      const averageThreshold = Math.max(options.motionThreshold ?? 1.5, noiseFloor * 2.5 + 0.5)
      const strongAverageThreshold = Math.max(5, noiseFloor * 4 + 1)
      if (measurement) {
        motionMetrics.value = {
          averageDifference: measurement.averageDifference,
          changedPixelRatio: measurement.changedPixelRatio,
          noiseFloor,
        }
      }
      if (measurement && isMotionDetected(measurement, {
        averageDifference: averageThreshold,
        changedPixelRatio: 0.025,
        strongAverageDifference: strongAverageThreshold,
      })) {
        lastMotionAt.value = new Date()
        wakeScreen(isDimmed.value ? 'Présence détectée devant l’écran' : 'Mouvement détecté par la caméra')
      } else if (measurement && !isDimmed.value) {
        noiseFloor = noiseFloor === 0
          ? measurement.averageDifference
          : noiseFloor * 0.9 + measurement.averageDifference * 0.1
      }
    }
    previousFrame = luminance
    motionReady.value = true
    motionTimer = setTimeout(inspectMotion, SAMPLE_INTERVAL_MS)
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
      video.autoplay = true
      video.playsInline = true
      video.setAttribute('webkit-playsinline', '')
      cameraStatus.value = 'ready'
      // The stream is already obtained. Safari may delay play() or media events;
      // neither should leave the UI stuck in "requesting".
      const readiness = await makeVideoReady(video, stream)
      if (!readiness.ready) {
        cameraErrorMessage.value = videoDiagnostic(video, stream, readiness.playbackError)
      }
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
    motionReady: readonly(motionReady),
    motionMetrics: readonly(motionMetrics),
    lastWakeReason: readonly(lastWakeReason),
    wakeScreen,
    startCamera,
    stopCamera,
  }
}
