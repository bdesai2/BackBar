import { describe, it, expect } from 'vitest'
import structuredRaw from '../../data/iba/structured.json?raw'
import sql from '../../supabase/migrations/20261212000100_seed_iba_classics.sql?raw'
import { isTrackedType, violatesPrefs } from './ingredients'

interface Ing { source: string; generic_type: string | null; unit: string; amount: number; optional: boolean }
interface Rec { slug: string; name: string; ingredients: Ing[]; method: string[] }

const data: Rec[] = JSON.parse(structuredRaw)
const SKIPPED = ['zombie', 've-n-to']

describe('IBA classics seed data', () => {
  it('has the full IBA list', () => {
    expect(data.length).toBe(102)
  })
  it('maps every ingredient to a generic type with a sane amount and unit', () => {
    for (const r of data) {
      expect(r.ingredients.length, r.name).toBeGreaterThanOrEqual(2)
      for (const i of r.ingredients) {
        expect(i.generic_type, `${r.name}: ${i.source}`).toMatch(/^[a-z0-9_]+$/)
        expect(i.amount, `${r.name}: ${i.source}`).toBeGreaterThan(0)
        expect(['oz', 'dash', 'drop', 'tsp', 'tbsp', 'barspoon', 'ea', 'top'], `${r.name}: ${i.source}`).toContain(i.unit)
      }
    }
  })
  it('has unique names that do not collide with the original 15 seeds', () => {
    const names = data.map((r) => r.name)
    expect(new Set(names).size).toBe(names.length)
    for (const existing of ['Godfather', 'Toki Highball', 'Tomate', 'Mulled Wine', 'Hot Toddy']) {
      expect(names).not.toContain(existing)
    }
  })
  it('keeps sugar, syrups, eggs and dairy out of the bottle list', () => {
    for (const r of data) for (const i of r.ingredients) {
      if (/(?<!_)water$|syrup$|^sugar$|cream|egg_/.test(i.generic_type!) && i.generic_type !== 'agave_nectar') {
        if (/(orgeat|grenadine|raspberry|passion_fruit)_syrup|^orgeat|^grenadine/.test(i.generic_type!)) continue
        expect(isTrackedType(i.generic_type!), `${r.name}: ${i.generic_type}`).toBe(false)
      }
    }
  })
  it('tracks sodas, juices, coffee and cider like bottles (but not lemon and lime)', () => {
    for (const r of data) for (const i of r.ingredients) {
      if (/_juice$|_soda$|^cola$|^ginger_(beer|ale)$|^tonic_water$|^espresso$|coffee$|cider$/.test(i.generic_type!) && !['lemon_juice', 'lime_juice'].includes(i.generic_type!)) {
        expect(isTrackedType(i.generic_type!), `${r.name}: ${i.generic_type}`).toBe(true)
      }
    }
  })
  it('flags egg and dairy recipes via violatesPrefs', () => {
    const flagged = data
      .filter((r) => violatesPrefs(r.ingredients.map((i) => ({ generic_type: i.generic_type!, optional: i.optional })), { no_egg: true, no_dairy: true }))
      .map((r) => r.name)
    for (const n of ['Ramos Fizz', 'Alexander', 'Grasshopper', 'Pisco Sour', 'Clover Club']) expect(flagged).toContain(n)
    expect(flagged).not.toContain('Negroni')
  })
})

describe('generated migration', () => {
  it('seeds every recipe except the skipped house-made-mix ones', () => {
    const expected = data.filter((r) => !SKIPPED.includes(r.slug))
    expect(sql).toContain(`(${expected.length} recipes)`)
    for (const r of expected) expect(sql).toContain(`('${r.name.replace(/'/g, "''")}', 'classic'`)
    for (const s of SKIPPED) {
      const name = data.find((r) => r.slug === s)!.name
      expect(sql).not.toContain(`('${name}', 'classic'`)
    }
  })
  it('has no semicolons except the two statement ends (SQL editors split on them)', () => {
    const body = sql.split('\n').filter((l) => !l.startsWith('--')).join('\n')
    expect(body.match(/;/g)).toHaveLength(2)
  })
  it('is re-runnable and credits IBA', () => {
    expect(sql).toMatch(/where not exists/)
    expect(sql).toContain("'IBA'")
    expect(sql).toContain('iba-world.com')
  })
})
