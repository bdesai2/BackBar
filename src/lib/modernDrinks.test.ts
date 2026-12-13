import { describe, it, expect } from 'vitest'
import drinksRaw from '../../data/modern/drinks.json?raw'
import sql from '../../supabase/migrations/20261214000000_modern_drinks.sql?raw'
import { GENERIC_PRODUCTS } from './referenceProducts'
import { FLAVORS, COLORS } from './recipeTags'
import { isTrackedType, MIXER_TYPES } from './ingredients'
import { drinkStats } from './nutrition'

interface Drink {
  name: string; creator: string; country: string | null; glass: string; steps: string[]; flavors: string[]; color: string
  ingredients: [string, number, string, boolean?][]
}
const drinks: Drink[] = JSON.parse(drinksRaw)
const UNITS = ['oz', 'dash', 'drop', 'tsp', 'tbsp', 'barspoon', 'ea', 'top']
const KNOWN_GENERIC = new Set(GENERIC_PRODUCTS.map(([t]) => t))

describe('modern drinks data', () => {
  it('has around two dozen uniquely named, credited drinks', () => {
    expect(drinks.length).toBeGreaterThanOrEqual(20)
    expect(new Set(drinks.map((d) => d.name)).size).toBe(drinks.length)
    for (const d of drinks) {
      expect(d.creator, d.name).toBeTruthy()
      expect(d.steps.length, d.name).toBeGreaterThan(0)
    }
  })
  it('uses valid units, amounts, flavors and colors', () => {
    const colors = COLORS.map((c) => c.id)
    for (const d of drinks) {
      expect(d.ingredients.length, d.name).toBeGreaterThanOrEqual(2)
      for (const [type, amount, unit] of d.ingredients) {
        expect(type, d.name).toMatch(/^[a-z0-9_]+$/)
        expect(amount, `${d.name}: ${type}`).toBeGreaterThan(0)
        expect(UNITS, `${d.name}: ${type}`).toContain(unit)
      }
      for (const f of d.flavors) expect(FLAVORS as readonly string[], d.name).toContain(f)
      expect(colors, d.name).toContain(d.color)
    }
  })
  it('every tracked ingredient can be added to the inventory by typing its name', () => {
    for (const d of drinks) for (const [type] of d.ingredients) {
      if (isTrackedType(type)) {
        const known = KNOWN_GENERIC.has(type) || MIXER_TYPES.has(type) || ['bourbon_or_rye', 'cognac_or_brandy'].includes(type)
        expect(known, `${d.name}: ${type} has no catalog entry`).toBe(true)
      }
    }
  })
  it('every drink has a strength estimate', () => {
    for (const d of drinks) {
      const stats = drinkStats(d.ingredients.map(([generic_type, amount, unit]) => ({ generic_type, amount, unit })))
      expect(stats, d.name).not.toBeNull()
    }
  })
  it('the migration is in step with the data file', () => {
    expect(sql).toContain("'modern'")
    for (const d of drinks) expect(sql, d.name).toContain(d.name.replace(/'/g, "''"))
  })
})
