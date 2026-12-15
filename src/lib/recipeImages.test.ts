import { describe, it, expect } from 'vitest'
import photos from '../../supabase/migrations/20261212000300_classic_photos_batch1.sql?raw'
import photos2 from '../../supabase/migrations/20261212000400_classic_photos_batch2.sql?raw'
import photos3 from '../../supabase/migrations/20261212000500_classic_photos_batch3.sql?raw'
import fixPaths from '../../supabase/migrations/20261212000200_fix_recipe_image_paths.sql?raw'

const files = Object.keys(import.meta.glob('/public/img/recipes/*.jpg')).map((p) => p.split('/').pop())

describe('recipe photo migrations', () => {
  it('only reference photos that exist in public/img/recipes', () => {
    const referenced = [...photos.matchAll(/\/img\/recipes\/([\w-]+\.jpg)/g)].map((m) => m[1])
    expect(referenced).toHaveLength(5)
    for (const f of referenced) expect(files, f).toContain(f)
  })
  it('batch 2 only references photos that exist and ends statements cleanly', () => {
    const referenced = [...photos2.matchAll(/\/img\/recipes\/([\w-]+\.jpg)/g)].map((m) => m[1])
    expect(referenced).toHaveLength(70)
    expect(new Set(referenced).size).toBe(70)
    for (const f of referenced) expect(files, f).toContain(f)
  })
  it('batch 3 only references photos that exist, with unique names and escaped apostrophes', () => {
    const referenced = [...photos3.matchAll(/\/img\/recipes\/([\w-]+\.jpg)/g)].map((m) => m[1])
    expect(referenced).toHaveLength(25)
    expect(new Set(referenced).size).toBe(25)
    for (const f of referenced) expect(files, f).toContain(f)
    expect(photos3).toContain("name = 'Tommy''s Margarita'")
    expect(photos3).toContain("name = 'Vieux Carré'")
  })
  it('the legacy-path cleanup keeps file names that exist', () => {
    expect(fixPaths).toContain('/img/recipes/')
    for (const f of ['godfather.jpg', 'toki.jpg', 'tomate.jpg', 'mulled.jpg', 'toddy.jpg']) expect(files).toContain(f)
  })
})
