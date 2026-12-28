import { describe, expect, it } from 'vitest'

import { isMotionDetected, measureLuminanceDifference } from './motion'

describe('détection de mouvement par luminance', () => {
  it('ne réveille pas pour une scène de référence identique', () => {
    const frame = new Uint8ClampedArray([40, 40, 40, 40])
    const measurement = measureLuminanceDifference(frame, frame)
    expect(measurement?.averageDifference).toBe(0)
    expect(isMotionDetected(measurement!)).toBe(false)
  })

  it('réveille pour une silhouette ou une zone changée dans la scène de référence', () => {
    const previous = new Uint8ClampedArray(100).fill(10)
    const current = new Uint8ClampedArray(100).fill(10)
    for (let index = 0; index < 20; index += 1) current[index] = 40
    const measurement = measureLuminanceDifference(previous, current)
    expect(measurement?.changedPixelRatio).toBe(0.2)
    expect(isMotionDetected(measurement!)).toBe(true)
  })

  it('détecte un changement fort même s’il est plus localisé', () => {
    const previous = new Uint8ClampedArray(100).fill(10)
    const current = new Uint8ClampedArray(100).fill(10)
    for (let index = 0; index < 20; index += 1) current[index] = 100
    expect(isMotionDetected(measureLuminanceDifference(previous, current)!)).toBe(true)
  })

  it('ignore un changement uniforme de lumière', () => {
    const previous = new Uint8ClampedArray(100).fill(10)
    const current = new Uint8ClampedArray(100).fill(30)
    const measurement = measureLuminanceDifference(previous, current, 6)
    expect(measurement?.globalShift).toBe(20)
    expect(measurement?.averageDifference).toBe(0)
    expect(isMotionDetected(measurement!)).toBe(false)
  })

  it('détecte une petite silhouette dans une scène sombre', () => {
    const previous = new Uint8ClampedArray(100).fill(8)
    const current = new Uint8ClampedArray(100).fill(8)
    for (let index = 0; index < 40; index += 1) current[index] = 0
    const measurement = measureLuminanceDifference(previous, current, 4)
    expect(measurement?.changedPixelRatio).toBe(0.4)
    expect(isMotionDetected(measurement!, { averageDifference: 1.5, changedPixelRatio: 0.025, strongAverageDifference: 5 })).toBe(true)
  })
})
