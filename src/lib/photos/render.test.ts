import { afterEach, describe, expect, it, vi } from 'vitest'
import { loadWorking, toJpeg } from './render'

const canvases: { width: number; height: number }[] = []

function browser(decode: (options?: unknown) => Promise<unknown>) {
  canvases.length = 0
  vi.stubGlobal('createImageBitmap', (_: Blob, options?: unknown) => decode(options))
  vi.stubGlobal('document', {
    createElement: () => {
      const canvas = {
        width: 0,
        height: 0,
        getContext: () => ({ fillRect() {}, translate() {}, rotate() {}, drawImage() {} }),
        toBlob: (done: (blob: Blob) => void) => done(new Blob()),
      }
      canvases.push(canvas)
      return canvas
    },
  })
}

const bitmap = { width: 400, height: 300, close() {} }

afterEach(() => vi.unstubAllGlobals())

describe('picture preparation', () => {
  it('still reads a picture on a browser that does not know the rotation option', async () => {
    browser(async (options) => {
      if (options) throw new TypeError('unknown value')
      return bitmap
    })
    expect((await loadWorking(new Blob(), 0)).width).toBe(400)
  })
  it('reports a file that is not a picture', async () => {
    browser(async () => { throw new Error('InvalidStateError') })
    await expect(loadWorking(new Blob(), 0)).rejects.toThrow('InvalidStateError')
  })
  it('releases its temporary canvas, as phones run out of canvas memory', async () => {
    browser(async () => bitmap)
    const working = await loadWorking(new Blob(), 0)
    await toJpeg(working, null, 200)
    expect([canvases[1].width, canvases[1].height]).toEqual([0, 0])
    expect(working.width).toBe(400)
  })
})
