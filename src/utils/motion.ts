export interface MotionMeasurement {
  averageDifference: number
  changedPixelRatio: number
  globalShift: number
}

export interface MotionThresholds {
  averageDifference: number
  changedPixelRatio: number
  strongAverageDifference: number
}

export const DEFAULT_MOTION_THRESHOLDS: MotionThresholds = {
  averageDifference: 4,
  changedPixelRatio: 0.04,
  strongAverageDifference: 10,
}

export function measureLuminanceDifference(
  previous: Uint8ClampedArray,
  current: Uint8ClampedArray,
  pixelDelta = 12,
): MotionMeasurement | null {
  if (previous.length === 0 || previous.length !== current.length) return null

  let totalDifference = 0
  let totalSignedDifference = 0
  for (let index = 0; index < current.length; index += 1) {
    totalSignedDifference += current[index] - previous[index]
  }
  const globalShift = totalSignedDifference / current.length

  let changedPixels = 0
  for (let index = 0; index < current.length; index += 1) {
    const difference = Math.abs((current[index] - previous[index]) - globalShift)
    totalDifference += difference
    if (difference >= pixelDelta) changedPixels += 1
  }

  return {
    averageDifference: totalDifference / current.length,
    changedPixelRatio: changedPixels / current.length,
    globalShift,
  }
}

export function isMotionDetected(
  measurement: MotionMeasurement,
  thresholds: MotionThresholds = DEFAULT_MOTION_THRESHOLDS,
): boolean {
  return measurement.averageDifference >= thresholds.strongAverageDifference
    || (
      measurement.averageDifference >= thresholds.averageDifference
      && measurement.changedPixelRatio >= thresholds.changedPixelRatio
    )
}
