import { describe, it, expect } from 'vitest'
import sql from '../../supabase/migrations/20261216000000_modern_photos.sql?raw'
import modern from '../../data/modern/drinks.json'

const files = Object.keys(import.meta.glob('/public/img/recipes/*.jpg')).map((p) => p.split('/').pop())

describe('modern drink photos migration', () => {
  it('references 24 unique photos that exist', () => {
    const referenced = [...sql.matchAll(/\/img\/recipes\/([\w-]+\.jpg)/g)].map((m) => m[1])
    expect(referenced).toHaveLength(24)
    expect(new Set(referenced).size).toBe(24)
    for (const f of referenced) expect(files, f).toContain(f)
  })
  it('covers every modern drink by name, with apostrophes escaped', () => {
    const list = (Array.isArray(modern) ? modern : (modern as { drinks: { name: string }[] }).drinks) as { name: string }[]
    for (const d of list) expect(sql, d.name).toContain(`name = '${d.name.replace(/'/g, "''")}'`)
  })
})
