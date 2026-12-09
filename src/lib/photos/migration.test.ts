import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const sql = () => readFileSync('supabase/migrations/20261208000003_client_photos.sql', 'utf8').replace(/--.*$/gm, '')

describe('picture storage migration', () => {
  it('creates a private, JPEG-only folder', () => {
    expect(sql()).toMatch(/'client-photos', 'client-photos', false, \d+, ARRAY\['image\/jpeg'\]/)
  })
  it('lets only staff read, add and delete, and nobody overwrite', () => {
    const policies = sql().split('CREATE POLICY').slice(1)
    expect(policies.map((p) => /FOR (\w+)/.exec(p)?.[1]).sort()).toEqual(['DELETE', 'INSERT', 'SELECT'])
    for (const policy of policies) {
      expect(policy).toContain("bucket_id = 'client-photos'")
      expect(policy).toContain('is_staff()')
    }
  })
  it('stores all three picture fields together or none', () => {
    expect(sql()).toContain('num_nulls(photo_original_path, photo_token, photo_crop) IN (0, 3)')
  })
})
