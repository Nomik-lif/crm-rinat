import { fitWithin, outputSide, PHOTO, type Rotation } from './geometry'

/** A canvas with a white background, so transparent pictures do not turn black as JPEG. */
function blank(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('no canvas')
  context.fillStyle = '#fff'
  context.fillRect(0, 0, width, height)
  context.imageSmoothingQuality = 'high'
  return [canvas, context]
}

/** Gives a canvas's memory back at once. */
export function release(canvas: HTMLCanvasElement) {
  canvas.width = 0
  canvas.height = 0
}

/** Decodes with the phone's rotation data; browsers that reject the option apply the rotation by default. */
async function decode(source: Blob): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(source, { imageOrientation: 'from-image' })
  } catch (error) {
    if (!(error instanceof TypeError)) throw error
    return createImageBitmap(source)
  }
}

/** The picture the right way up (phone rotation data included), turned as asked, capped at the working size. */
export async function loadWorking(source: Blob, rotation: Rotation): Promise<HTMLCanvasElement> {
  const bitmap = await decode(source)
  const size = fitWithin(bitmap.width, bitmap.height, PHOTO.working)
  const turned = rotation === 90 || rotation === 270
  const [canvas, context] = blank(turned ? size.height : size.width, turned ? size.width : size.height)
  context.translate(canvas.width / 2, canvas.height / 2)
  context.rotate((rotation * Math.PI) / 180)
  context.drawImage(bitmap, -size.width / 2, -size.height / 2, size.width, size.height)
  bitmap.close()
  return canvas
}

/** A JPEG of the cropped square, or of the whole picture, no longer than `longest` and never enlarged. */
export function toJpeg(source: HTMLCanvasElement, region: { x: number; y: number; side: number } | null, longest: number): Promise<Blob> {
  const from = region ? { x: region.x, y: region.y, width: region.side, height: region.side } : { x: 0, y: 0, width: source.width, height: source.height }
  const size = region ? { width: outputSide(region.side, longest), height: outputSide(region.side, longest) } : fitWithin(source.width, source.height, longest)
  const [canvas, context] = blank(size.width, size.height)
  context.drawImage(source, from.x, from.y, from.width, from.height, 0, 0, size.width, size.height)
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => {
      release(canvas)
      if (blob) resolve(blob)
      else reject(new Error('no jpeg'))
    }, 'image/jpeg', PHOTO.quality),
  )
}
