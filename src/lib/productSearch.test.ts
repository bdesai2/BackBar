import { describe, it, expect } from 'vitest'
import { searchEverything } from './productSearch'
import { REFERENCE_PRODUCTS, GENERIC_PRODUCTS } from './referenceProducts'
import type { Product } from './matching'

const none = new Set<string>()
const top = (q: string, catalog: Product[] = []) => searchEverything(catalog, q, none)
const names = (q: string) => top(q).map((r) => `${r.brand} ${r.name}`)

const catalogProduct = (over: Partial<Product>): Product =>
  ({ id: 'p1', created_at: '', brand: 'Mr. Stacks', name: 'Amaretto', generic_type: 'amaretto', category: 'liqueur', abv: 15, upc: null, confirmed: true, ...over }) as Product

describe('searchEverything', () => {
  it('finds popular brands that nobody has scanned yet', () => {
    expect(names('tanqueray')[0]).toMatch(/Tanqueray/)
    expect(names('cointreau')[0]).toBe('Cointreau Orange Liqueur')
    expect(top('cointreau')[0].generic_type).toBe('triple_sec')
  })
  it('matches word prefixes while typing', () => {
    expect(names('camp')[0]).toMatch(/Campari/)
    expect(names('hend')[0]).toMatch(/Hendrick/)
  })
  it('forgives typos and whisky/whiskey', () => {
    expect(names('tanquerey')[0]).toMatch(/Tanqueray/)
    expect(top('bulliet').some((r) => /Bulleit/.test(r.brand))).toBe(true)
    expect(top('scotch whisky').some((r) => r.generic_type === 'blended_scotch')).toBe(true)
    expect(top('japanese whiskey').some((r) => r.generic_type === 'japanese_whisky')).toBe(true)
  })
  it('finds a generic type by name, in any word order', () => {
    const r = top('tequila')
    expect(r.some((x) => x.source === 'generic' && x.generic_type === 'tequila')).toBe(true)
    expect(top('sec triple').some((x) => x.generic_type === 'triple_sec')).toBe(true)
  })
  it('finds mixers, juices and coffee', () => {
    expect(top('ginger beer')[0]).toMatchObject({ generic_type: 'ginger_beer', source: 'mixer', brand: 'Mixer', abv: 0 })
    expect(top('orange juice').some((r) => r.generic_type === 'orange_juice')).toBe(true)
    expect(top('espresso')[0].generic_type).toBe('espresso')
  })
  it('puts a catalog product first and does not duplicate it from the built-in list', () => {
    const r = top('amaretto', [catalogProduct({})])
    expect(r[0]).toMatchObject({ source: 'catalog', brand: 'Mr. Stacks' })
    const again = top('mr stacks amaretto', [catalogProduct({})])
    expect(again.filter((x) => x.brand === 'Mr. Stacks')).toHaveLength(1)
  })
  it('hides products the user already owns', () => {
    const r = searchEverything([catalogProduct({})], 'mr stacks', new Set(['p1']))
    expect(r.some((x) => x.brand === 'Mr. Stacks')).toBe(false)
  })
  it('returns nothing for blank or unrelated queries', () => {
    expect(top('')).toEqual([])
    expect(top('   ')).toEqual([])
    expect(top('zzzzqqq')).toEqual([])
  })
})

describe('reference data', () => {
  it('has unique brand+name+abv keys and valid slugs', () => {
    const keys = REFERENCE_PRODUCTS.map(([b, n, , , abv]) => `${b}|${n}|${abv}`)
    expect(new Set(keys).size).toBe(keys.length)
    for (const [, , type, , abv] of REFERENCE_PRODUCTS) {
      expect(type).toMatch(/^[a-z0-9_]+$/)
      expect(abv).toBeGreaterThanOrEqual(0)
    }
    const generic = GENERIC_PRODUCTS.map((g) => g[0])
    expect(new Set(generic).size).toBe(generic.length)
  })
  it('uses the recipe vocabulary for the types recipes ask for', () => {
    const types = new Set([...REFERENCE_PRODUCTS.map((r) => r[2]), ...GENERIC_PRODUCTS.map((g) => g[0])])
    for (const t of ['gin', 'rum', 'tequila', 'triple_sec', 'campari', 'sweet_vermouth', 'dry_vermouth', 'bourbon', 'rye_whiskey', 'cognac', 'sparkling_wine', 'amaretto', 'coffee_liqueur']) {
      expect(types.has(t), t).toBe(true)
    }
  })
})
