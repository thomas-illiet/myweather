export interface VideoReadinessTarget {
  readyState: number
  videoWidth: number
  videoHeight: number
  addEventListener(type: string, listener: () => void): void
  removeEventListener(type: string, listener: () => void): void
}

export const HAVE_METADATA = 1
export const VIDEO_READY_TIMEOUT_MS = 1500

export function isVideoFrameReady(video: VideoReadinessTarget): boolean {
  return video.readyState >= HAVE_METADATA && video.videoWidth > 0 && video.videoHeight > 0
}

export function waitForVideoReadiness(
  video: VideoReadinessTarget,
  timeoutMs = VIDEO_READY_TIMEOUT_MS,
): Promise<boolean> {
  if (isVideoFrameReady(video)) return Promise.resolve(true)

  return new Promise((resolve) => {
    let settled = false
    const cleanup = () => {
      clearTimeout(timeout)
      video.removeEventListener('loadedmetadata', onReady)
      video.removeEventListener('canplay', onReady)
      video.removeEventListener('error', onError)
    }
    const finish = (ready: boolean) => {
      if (settled) return
      settled = true
      cleanup()
      resolve(ready)
    }
    const onReady = () => {
      if (isVideoFrameReady(video)) finish(true)
    }
    const onError = () => finish(false)
    const timeout = setTimeout(() => finish(false), timeoutMs)

    video.addEventListener('loadedmetadata', onReady)
    video.addEventListener('canplay', onReady)
    video.addEventListener('error', onError)
  })
}
