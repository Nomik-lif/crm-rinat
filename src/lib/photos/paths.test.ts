import { describe, expect, it } from 'vitest'
import { filesToRemove, isPathFor, largePath, newToken, originalPath, thumbPath } from './paths'

const old = { originalPath: originalPath('c1', 'aaa'), token: 'aaa' }
const all = ['c1/aaa-large.jpg', 'c1/aaa-original.jpg', 'c1/aaa-thumb.jpg']

describe('picture file names', () => {
  it('names the three files inside the client folder', () => {
    expect([old.originalPath, thumbPath('c1', 'aaa'), largePath('c1', 'aaa')]).toEqual(['c1/aaa-original.jpg', 'c1/aaa-thumb.jpg', 'c1/aaa-large.jpg'])
    expect(newToken()).toMatch(/^[0-9a-f]{12}$/)
    expect(newToken()).not.toBe(newToken())
  })
  it('keeps the uncropped file on a re-crop', () => {
    expect(filesToRemove('c1', old, { originalPath: old.originalPath, token: 'bbb' }).sort()).toEqual(['c1/aaa-large.jpg', 'c1/aaa-thumb.jpg'])
  })
  it('removes all three on a new upload or a removal', () => {
    expect(filesToRemove('c1', old, { originalPath: 'c1/bbb-original.jpg', token: 'bbb' }).sort()).toEqual(all)
    expect(filesToRemove('c1', old, null).sort()).toEqual(all)
    expect(filesToRemove('c1', null, old)).toEqual([])
  })
  it('after a re-crop, removes the older original together with the newer small files', () => {
    expect(filesToRemove('c1', { originalPath: old.originalPath, token: 'bbb' }, null).sort()).toEqual(['c1/aaa-original.jpg', 'c1/bbb-large.jpg', 'c1/bbb-thumb.jpg'])
  })
  it('accepts only this client’s own file names', () => {
    expect(isPathFor('c1', old)).toBe(true)
    expect(isPathFor('c1', { originalPath: 'c2/aaa-original.jpg', token: 'aaa' })).toBe(false)
    expect(isPathFor('c1', { originalPath: 'c1/aaa-original.jpg', token: '../x' })).toBe(false)
    expect(isPathFor('c1', { originalPath: 'c1/../c2/aaa-original.jpg', token: 'aaa' })).toBe(false)
  })
})
