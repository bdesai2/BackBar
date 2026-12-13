import { describe, it, expect } from 'vitest'
import { rankPurchasesByType, type Product, type RecipeWithIngredients } from './matching'

const prod = (generic_type: string): Product =>
  ({ id: generic_type, generic_type, brand: 'b', name: generic_type, category: 'spirit', abv: 40, upc: null, confirmed: true, created_at: '' }) as Product

const rec = (id: string, types: string[], optionalTypes: string[] = []): RecipeWithIngredients =>
  ({
    id, name: id, kind: 'classic',
    ingredients: [
      ...types.map((t, i) => ({ id: `${id}${i}`, recipe_id: id, generic_type: t, amount: 1, unit: 'oz', optional: false })),
      ...optionalTypes.map((t, i) => ({ id: `${id}o${i}`, recipe_id: id, generic_type: t, amount: 1, unit: 'oz', optional: true })),
    ],
  }) as unknown as RecipeWithIngredients

describe('rankPurchasesByType', () => {
  const recipes = [
    rec('negroni', ['gin', 'campari', 'sweet_vermouth']),
    rec('boulevardier', ['bourbon', 'campari', 'sweet_vermouth']),
    rec('americano', ['campari', 'sweet_vermouth', 'mint']),
    rec('gimlet', ['gin', 'sugar']),
    rec('daiquiri', ['rum', 'sugar', 'mint']),
  ]

  it('ranks by drinks unlocked now, then by drinks brought one bottle closer', () => {
    const r = rankPurchasesByType([prod('gin'), prod('rum')], recipes)
    // owning gin+rum: gimlet and daiquiri already makeable (mixers ignored) -> not purchases.
    // negroni and americano each need campari + sweet vermouth; boulevardier is 3 bottles away so is left out.
    expect(r.map((x) => x.genericType)).toEqual(['campari', 'sweet_vermouth'])
    expect(r[0].unlocks).toHaveLength(0)
    expect(r[0].closer.map((x) => x.id)).toEqual(['negroni', 'americano'])
  })

  it('a missing type that completes drinks outranks one that only gets closer', () => {
    const r = rankPurchasesByType([prod('gin'), prod('campari')], recipes)
    expect(r[0].genericType).toBe('sweet_vermouth')
    expect(r[0].unlocks.map((x) => x.id)).toEqual(['negroni', 'americano'])
  })

  it('ignores drinks that are already makeable and drinks 3+ bottles away', () => {
    const far = rec('far', ['a', 'b', 'c'])
    const r = rankPurchasesByType([prod('gin')], [rec('gimlet', ['gin', 'sugar']), far])
    expect(r).toEqual([])
  })

  it('does not count optional ingredients', () => {
    const r = rankPurchasesByType([prod('gin')], [rec('x', ['gin'], ['maraschino'])])
    expect(r).toEqual([])
  })

  it('respects egg and dairy preferences', () => {
    const fizz = rec('fizz', ['gin', 'egg_white', 'campari'])
    expect(rankPurchasesByType([prod('gin')], [fizz], { no_egg: false, no_dairy: false })[0].genericType).toBe('campari')
    expect(rankPurchasesByType([prod('gin')], [fizz], { no_egg: true, no_dairy: false })).toEqual([])
  })

  it('counts stand-ins as owned', () => {
    const r = rankPurchasesByType([prod('single_malt_scotch')], [rec('rn', ['scotch_whisky', 'drambuie'])])
    expect(r.map((x) => x.genericType)).toEqual(['drambuie'])
  })

  it('recommends juices and sodas now that they are tracked', () => {
    const r = rankPurchasesByType([prod('rum')], [rec('daiquiri', ['rum', 'orange_juice']), rec('cuba', ['rum', 'orange_juice', 'cola'])])
    expect(r[0].genericType).toBe('orange_juice')
    expect(r[0].unlocks.map((x) => x.id)).toEqual(['daiquiri'])
    expect(r[0].closer.map((x) => x.id)).toEqual(['cuba'])
  })
})
