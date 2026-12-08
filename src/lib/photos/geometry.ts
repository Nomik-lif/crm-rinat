// Sizes agreed in docs/superpowers/specs/2026-12-08-profile-pictures-design.md
export const PHOTO = {
  thumb: 192,
  large: 500,
  original: 600,
  // The first crop is cut from a copy this large: phones cannot draw much bigger canvases
  working: 3000,
  warnBelow: 200,
  quality: 0.82,
  maxBytes: 20 * 1024 * 1024,
}

export type Rotation = 0 | 90 | 180 | 270

/** x, y, width and height are percentages of the picture after rotation. */
export type CropArea = { x: number; y: number; width: number; height: number; rotation: Rotation }

/** Shrinks so the longest side fits; a smaller picture keeps its size. */
export function fitWithin(width: number, height: number, longest: number): { width: number; height: number } {
  const scale = Math.min(1, longest / Math.max(width, height))
  return { width: Math.round(width * scale), height: Math.round(height * scale) }
}

/** The side of a saved square: the target size, or less when the crop itself is smaller. */
export const outputSide = (cropSide: number, target: number) => Math.min(Math.round(cropSide), target)

/** The cropped square in pixels, always inside the picture. */
export function cropPixels(area: CropArea, width: number, height: number): { x: number; y: number; side: number } {
  const side = Math.min(width, height, Math.round(Math.min((area.width / 100) * width, (area.height / 100) * height)))
  const inside = (value: number, max: number) => Math.max(0, Math.min(Math.round(value), max))
  return { x: inside((area.x / 100) * width, width - side), y: inside((area.y / 100) * height, height - side), side }
}
