import { describe, expect, it } from 'vitest'
import { uploadThenRecord } from './save'

const files: [string, string][] = [['t', '1'], ['l', '2']]

function run(opts: { uploadFails?: string; answer?: { ok: true } | { ok: false; message: string } | 'lost' }) {
  const stored: string[] = []
  const done = uploadThenRecord(files, {
    upload: async (path) => {
      if (path === opts.uploadFails) throw new Error('no')
      stored.push(path)
    },
    remove: async (paths) => { for (const p of paths) stored.splice(stored.indexOf(p), 1) },
    record: async () => {
      if (opts.answer === 'lost') throw new Error('offline')
      return opts.answer ?? { ok: true }
    },
  })
  return { done, stored }
}

describe('uploadThenRecord', () => {
  it('keeps the files once recorded', async () => {
    const { done, stored } = run({})
    expect(await done).toEqual({ ok: true })
    expect(stored).toEqual(['t', 'l'])
  })
  it('removes what was uploaded when a later upload fails', async () => {
    const { done, stored } = run({ uploadFails: 'l' })
    await expect(done).rejects.toThrow()
    expect(stored).toEqual([])
  })
  it('removes the uploads when the record is refused', async () => {
    const { done, stored } = run({ answer: { ok: false, message: 'x' } })
    expect(await done).toEqual({ ok: false, message: 'x' })
    expect(stored).toEqual([])
  })
  it('keeps the uploads when the answer was lost: they may already be recorded', async () => {
    const { done, stored } = run({ answer: 'lost' })
    await expect(done).rejects.toThrow()
    expect(stored).toEqual(['t', 'l'])
  })
})
