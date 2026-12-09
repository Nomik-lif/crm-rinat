import { beforeEach, describe, expect, it, vi } from 'vitest'
import { removeClientPhoto, setClientPhoto } from './client-photos'

type Row = { photo_original_path: string | null; photo_token: string | null }

// A stand-in database and storage folder that remembers what was done, in order
const world = {
  row: null as Row | null,
  files: [] as string[],
  calls: [] as string[],
  updateFails: false,
  removeRefused: false,
}

vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({
    auth: { getUser: async () => ({ data: { user: { id: 'u' } } }) },
    from: () => ({
      select: () => {
        const read = { eq: () => read, is: () => read, maybeSingle: async () => ({ data: world.row && { ...world.row } }) }
        return read
      },
      update: (values: Partial<Row>) => {
        const wanted: [string, unknown][] = []
        const write = {
          eq: (column: string, value: unknown) => { wanted.push([column, value]); return write },
          is: (column: string, value: unknown) => { wanted.push([column, value]); return write },
          select: async () => {
            const stored: Record<string, unknown> = { id: 'c1', deleted_at: null, ...world.row }
            const hit = !world.updateFails && wanted.every(([column, value]) => stored[column] === value)
            world.calls.push(hit ? 'update' : 'update refused')
            if (hit) Object.assign(world.row as Row, values)
            return { data: hit ? [{ id: 'c1' }] : [], error: null }
          },
        }
        return write
      },
    }),
    storage: {
      from: () => ({
        remove: async (paths: string[]) => {
          world.calls.push(`remove ${[...paths].sort().join(' ')}`)
          if (!world.removeRefused) world.files = world.files.filter((f) => !paths.includes(f))
          return { data: [], error: null }
        },
        list: async (folder: string) => ({ data: world.files.filter((f) => f.startsWith(`${folder}/`)).map((f) => ({ name: f.slice(folder.length + 1) })), error: null }),
      }),
    },
  }),
}))

const crop = { x: 0, y: 0, width: 100, height: 100, rotation: 0 as const }
const current = { photo_original_path: 'c1/aaa-original.jpg', photo_token: 'aaa' }

beforeEach(() => {
  Object.assign(world, { row: { ...current }, files: ['c1/aaa-original.jpg', 'c1/aaa-thumb.jpg', 'c1/aaa-large.jpg'], calls: [], updateFails: false, removeRefused: false })
})

describe('setClientPhoto', () => {
  it('deletes the old files only after the record is saved', async () => {
    const result = await setClientPhoto('c1', { originalPath: 'c1/bbb-original.jpg', token: 'bbb' }, crop)
    expect(result.ok).toBe(true)
    expect(world.calls).toEqual(['update', 'remove c1/aaa-large.jpg c1/aaa-original.jpg c1/aaa-thumb.jpg'])
  })
  it('deletes nothing when the record is not saved', async () => {
    world.updateFails = true
    const result = await setClientPhoto('c1', { originalPath: 'c1/bbb-original.jpg', token: 'bbb' }, crop)
    expect(result.ok).toBe(false)
    expect(world.calls).toEqual(['update refused'])
  })
  it('keeps the uncropped file on a re-crop of the current picture', async () => {
    await setClientPhoto('c1', { originalPath: 'c1/aaa-original.jpg', token: 'bbb' }, crop)
    expect(world.calls).toEqual(['update', 'remove c1/aaa-large.jpg c1/aaa-thumb.jpg'])
  })
  it('saves the first picture of a client', async () => {
    world.row = { photo_original_path: null, photo_token: null }
    expect((await setClientPhoto('c1', { originalPath: 'c1/bbb-original.jpg', token: 'bbb' }, crop)).ok).toBe(true)
  })
  it('refuses a re-crop of a picture that was replaced or removed meanwhile', async () => {
    for (const row of [{ photo_original_path: 'c1/ccc-original.jpg', photo_token: 'ccc' }, { photo_original_path: null, photo_token: null }]) {
      world.row = { ...row }
      world.calls = []
      const result = await setClientPhoto('c1', { originalPath: 'c1/aaa-original.jpg', token: 'bbb' }, crop)
      expect(result).toEqual({ ok: false, message: 'התמונה שונתה בחלון אחר. רענני את הדף ונסי שוב.' })
      expect(world.calls).toEqual([])
    }
  })
})

describe('removeClientPhoto', () => {
  it('deletes every file in the client folder, leftovers included, before clearing the record', async () => {
    world.files.push('c1/ddd-thumb.jpg', 'c2/eee-thumb.jpg')
    const result = await removeClientPhoto('c1')
    expect(result.ok).toBe(true)
    expect(world.calls).toEqual(['remove c1/aaa-large.jpg c1/aaa-original.jpg c1/aaa-thumb.jpg c1/ddd-thumb.jpg', 'update'])
    expect(world.files).toEqual(['c2/eee-thumb.jpg'])
  })
  it('keeps the record when the files could not be deleted', async () => {
    world.removeRefused = true
    expect((await removeClientPhoto('c1')).ok).toBe(false)
    expect(world.row).toEqual(current)
  })
})
