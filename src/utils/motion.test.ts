import { describe, expect, it } from 'vitest'

import { isMotionDetected, measureLuminanceDifference } from './motion'

describe('détection de mouvement par luminance', () => {
  it('ignore deux images identiques', () => {
    const frame = new Uint8ClampedArray([40, 40, 40, 40])
    const measurement = measureLuminanceDifference(frame, frame)
    expect(measurement?.averageDifference).toBe(0)
    expect(isMotionDetected(measurement!)).toBe(false)
  })

  it('détecte un changement local assez important', () => {
    const previous = new Uint8ClampedArray([10, 10, 10, 10, 10, 10, 10, 10])
    const current = new Uint8ClampedArray([10, 10, 10, 10, 40, 40, 40, 40])
    const measurement = measureLuminanceDifference(previous, current)
    expect(measurement?.changedPixelRatio).toBe(0.5)
    expect(isMotionDetected(measurement!)).toBe(true)
  })

  it('détecte un changement fort même s’il est plus localisé', () => {
    const previous = new Uint8ClampedArray(100).fill(10)
    const current = new Uint8ClampedArray(100).fill(10)
    for (let index = 0; index < 20; index += 1) current[index] = 100
    expect(isMotionDetected(measureLuminanceDifference(previous, current)!)).toBe(true)
  })
})
