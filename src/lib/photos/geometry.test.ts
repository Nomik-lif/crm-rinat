import { describe, expect, it } from 'vitest'
import { cropPixels, fitWithin, outputSide, PHOTO } from './geometry'

describe('picture sizes', () => {
  it('keeps the agreed sizes', () => {
    expect([PHOTO.thumb, PHOTO.large, PHOTO.original, PHOTO.warnBelow]).toEqual([192, 500, 600, 200])
  })
  it('shrinks to the longest side and never enlarges', () => {
    expect(fitWithin(4000, 3000, 600)).toEqual({ width: 600, height: 450 })
    expect(fitWithin(300, 200, 600)).toEqual({ width: 300, height: 200 })
    expect(outputSide(1200, 500)).toBe(500)
    expect(outputSide(150, 500)).toBe(150)
  })
  it('turns a crop in percentages into a square in pixels', () => {
    expect(cropPixels({ x: 25, y: 0, width: 50, height: 100, rotation: 0 }, 800, 400)).toEqual({ x: 200, y: 0, side: 400 })
  })
  it('keeps the square inside the picture when percentages round outwards', () => {
    expect(cropPixels({ x: 50.1, y: 0, width: 50.1, height: 100.2, rotation: 0 }, 800, 400)).toEqual({ x: 400, y: 0, side: 400 })
  })
})
