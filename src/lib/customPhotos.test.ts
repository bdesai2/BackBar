import { describe, it, expect } from 'vitest'
import sql from '../../supabase/migrations/20261216000100_custom_photos.sql?raw'

const files = Object.keys(import.meta.glob('/public/img/recipes/*.jpg')).map((p) => p.split('/').pop())

describe('custom recipe photos migration', () => {
  it('references 14 unique photos that exist', () => {
    const referenced = [...sql.matchAll(/\/img\/recipes\/([\w-]+\.jpg)/g)].map((m) => m[1])
    expect(referenced).toHaveLength(14)
    expect(new Set(referenced).size).toBe(14)
    for (const f of referenced) expect(files, f).toContain(f)
  })
  it('only fills recipes that have no photo yet', () => {
    const updates = sql.split('\n').filter((l) => l.startsWith('update'))
    for (const u of updates) expect(u).toContain("kind = 'custom' and image_path is null")
  })
})
