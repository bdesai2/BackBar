import { describe, it, expect } from 'vitest'
import { checkResult, sanitizeDrink, specHash, missingTypes, stapleTypes, recipeRow, ingredientRows, IMPORTED_LIMITS, allKnownTypes } from './customDrink'

const diet = { no_egg: false, no_dairy: false }
const drink = (ingredients: unknown[], over: object = {}) => ({
  name: 'Copper Hour', glass: 'coupe', garnish: 'Lemon twist', steps: ['Shake.', 'Strain.'], note: 'Bright and dry.',
  flavors: ['citrus'], color: 'yellow', ingredients, ...over,
})
const ing = (generic_type: string, amount = 1, unit = 'oz', optional = false) => ({ generic_type, amount, unit, optional })

describe('sanitizeDrink', () => {
  it('accepts a well-formed drink', () => {
    const d = sanitizeDrink(drink([ing('gin', 2), ing('lemon_juice', 0.75)]))
    expect(d?.name).toBe('Copper Hour')
    expect(d?.ingredients).toHaveLength(2)
  })
  it('rejects bad shapes, units, amounts and types', () => {
    expect(sanitizeDrink(null)).toBeNull()
    expect(sanitizeDrink(drink([ing('gin')]))).toBeNull() // one ingredient
    expect(sanitizeDrink(drink([ing('gin'), ing('lemon_juice', 1, 'cup')]))).toBeNull()
    expect(sanitizeDrink(drink([ing('gin'), ing('lemon_juice', -1)]))).toBeNull()
    expect(sanitizeDrink(drink([ing('gin'), ing('Lemon Juice')]))).toBeNull()
    expect(sanitizeDrink(drink([ing('gin'), ing('lemon_juice')], { steps: [] }))).toBeNull()
  })
  it('falls back to safe values for unknown glass, colour and flavors', () => {
    const d = sanitizeDrink(drink([ing('gin'), ing('lemon_juice')], { glass: 'bucket', color: 'plaid', flavors: ['citrus', 'weird'] }))!
    expect(d.glass).toBe('coupe')
    expect(d.color).toBe('amber')
    expect(d.flavors).toEqual(['citrus'])
  })
})

describe('missingTypes and checkResult', () => {
  const owned = ['gin', 'sweet_vermouth']

  it('ignores pantry staples and optional ingredients', () => {
    const d = sanitizeDrink(drink([ing('gin', 2), ing('lemon_juice'), ing('simple_syrup', 0.5), ing('campari', 0.5, 'oz', true)]))!
    expect(missingTypes(d, owned)).toEqual([])
  })
  it('accepts a drink made only from owned bottles and staples', () => {
    const r = checkResult({ drink: drink([ing('gin', 2), ing('sweet_vermouth'), ing('lemon_juice', 0.25)]), upgrade: null }, owned, diet)
    expect(r.drink.name).toBe('Copper Hour')
    expect(r.upgrade).toBeNull()
  })
  it('rejects a main drink that needs a bottle you do not own', () => {
    expect(() => checkResult({ drink: drink([ing('gin'), ing('campari')]), upgrade: null }, owned, diet)).toThrow(/something you do not have/)
  })
  it('accepts an upgrade that lacks exactly the bottle it names', () => {
    const r = checkResult(
      { drink: drink([ing('gin'), ing('sweet_vermouth')]), upgrade: { bottle_type: 'campari', reason: 'Bitter', drink: drink([ing('gin'), ing('campari'), ing('sweet_vermouth')], { name: 'Ember' }) } },
      owned, diet
    )
    expect(r.upgrade?.bottle_type).toBe('campari')
  })
  it('drops an upgrade that needs two new bottles or names the wrong one', () => {
    const two = { bottle_type: 'campari', reason: '', drink: drink([ing('gin'), ing('campari'), ing('aperol')], { name: 'Two' }) }
    const wrong = { bottle_type: 'aperol', reason: '', drink: drink([ing('gin'), ing('campari')], { name: 'Wrong' }) }
    const main = drink([ing('gin'), ing('sweet_vermouth')])
    expect(checkResult({ drink: main, upgrade: two }, owned, diet).upgrade).toBeNull()
    expect(checkResult({ drink: main, upgrade: wrong }, owned, diet).upgrade).toBeNull()
  })
  it('rejects egg and dairy when the user avoids them', () => {
    const egg = { drink: drink([ing('gin'), ing('egg_white', 1, 'ea')]), upgrade: null }
    expect(() => checkResult(egg, owned, { no_egg: true, no_dairy: false })).toThrow()
    expect(checkResult(egg, owned, diet).drink.name).toBe('Copper Hour')
  })
  it('counts a stand-in bottle, e.g. any scotch for scotch whisky', () => {
    const d = sanitizeDrink(drink([ing('scotch_whisky', 2), ing('lemon_juice')]))!
    expect(missingTypes(d, ['single_malt_scotch'])).toEqual([])
  })
})

describe('stapleTypes', () => {
  it('leaves out egg and dairy when avoided', () => {
    expect(stapleTypes({ no_egg: true, no_dairy: true })).not.toContain('egg_white')
    expect(stapleTypes({ no_egg: true, no_dairy: true })).not.toContain('cream')
    expect(stapleTypes(diet)).toContain('egg_white')
    expect(stapleTypes(diet)).toContain('lemon_juice')
  })
})

describe('saving', () => {
  const d = sanitizeDrink(drink([ing('gin', 2), ing('lemon_juice', 0.75)]))!
  it('hashes per user and per spec', async () => {
    const a = await specHash('u1', d)
    expect(a).toMatch(/^[0-9a-f]{64}$/)
    expect(await specHash('u1', d)).toBe(a)
    expect(await specHash('u2', d)).not.toBe(a)
    expect(await specHash('u1', { ...d, ingredients: [...d.ingredients, ing('simple_syrup', 0.5) as never] })).not.toBe(a)
  })
  it('builds a private custom recipe row and ingredient rows', () => {
    const row = recipeRow('u1', d, 'h', { flavors: ['citrus'], strength: null, base: null })
    expect(row).toMatchObject({ user_id: 'u1', kind: 'custom', tested: false, source: 'AI', spec_hash: 'h' })
    expect(ingredientRows('r1', d)).toEqual([
      { recipe_id: 'r1', generic_type: 'gin', amount: 2, unit: 'oz', optional: false },
      { recipe_id: 'r1', generic_type: 'lemon_juice', amount: 0.75, unit: 'oz', optional: false },
    ])
  })
})

describe('imported drinks', () => {
  const raw = (n: number, amount = 1) => ({
    name: 'Punch', glass: 'tiki', garnish: null, steps: ['Stir.'], note: '', flavors: [], color: 'red',
    ingredients: Array.from({ length: n }, (_, i) => ({ generic_type: `t${i}`, amount, unit: 'oz', optional: false })),
  })
  it('allows roomier batches than generated drinks', () => {
    expect(sanitizeDrink(raw(12))).toBeNull()
    expect(sanitizeDrink(raw(12), IMPORTED_LIMITS)).not.toBeNull()
    expect(sanitizeDrink(raw(3, 40))).toBeNull()
    expect(sanitizeDrink(raw(3, 40), IMPORTED_LIMITS)).not.toBeNull()
    expect(sanitizeDrink(raw(3, 100), IMPORTED_LIMITS)).toBeNull()
  })
  it('saves a private row marked imported, with the source and no mood', () => {
    const d = sanitizeDrink(raw(3))!
    const row = recipeRow('u1', d, 'h', { flavors: [], strength: null, base: null }, { source: 'example.com', url: 'https://example.com/x' })
    expect(row).toMatchObject({ user_id: 'u1', kind: 'custom', source: 'example.com' })
    expect(row.specs).toMatchObject({ imported: true, source_url: 'https://example.com/x' })
    expect(row.specs).not.toHaveProperty('generated')
    expect(row.specs).not.toHaveProperty('mood')
  })
  it('lists catalog and recipe types, staples included', () => {
    const t = allKnownTypes([{ ingredients: [{ generic_type: 'lemon_juice' }, { generic_type: 'zzz_new' }] }])
    expect(t).toContain('gin')
    expect(t).toContain('zzz_new')
    expect(new Set(t).size).toBe(t.length)
  })
})

describe('dream drink', () => {
  const owned = ['gin']
  const diet = { no_egg: true, no_dairy: true }
  const main = () => drink([ing('gin', 2), ing('lemon_juice', 0.75)])
  it('keeps a dream drink that needs bottles you do not own', () => {
    const r = checkResult({ drink: main(), upgrade: null, dream: drink([ing('mezcal', 2), ing('lemon_juice', 0.5)]) }, owned, diet)
    expect(r.dream?.ingredients.map((i) => i.generic_type)).toEqual(['mezcal', 'lemon_juice'])
    expect(missingTypes(r.dream!, owned)).toEqual(['mezcal'])
  })
  it('is null when absent, malformed or against the diet', () => {
    expect(checkResult({ drink: main(), upgrade: null }, owned, diet).dream).toBeNull()
    expect(checkResult({ drink: main(), upgrade: null, dream: { name: 'x' } }, owned, diet).dream).toBeNull()
    expect(checkResult({ drink: main(), upgrade: null, dream: drink([ing('mezcal', 2), ing('egg_white', 1)]) }, owned, diet).dream).toBeNull()
  })
})

describe('alcohol-free requests', () => {
  const owned = ['lime_juice', 'ginger_beer']
  const dry = () => drink([ing('lime_juice', 1), ing('ginger_beer', 3), ing('mint', 1, 'ea')])
  it('accepts alcohol-free drinks', () => {
    const r = checkResult({ drink: dry(), upgrade: null, dream: dry() }, owned, diet, true)
    expect(r.drink.name).toBe('Copper Hour')
    expect(r.dream).not.toBeNull()
  })
  it('rejects a main drink with alcohol, even a dash of bitters', () => {
    expect(() => checkResult({ drink: drink([ing('lime_juice', 1), ing('ginger_beer', 3), ing('angostura_aromatic', 2, 'dash')]), upgrade: null }, [...owned, 'angostura_aromatic'], diet, true)).toThrow(/alcohol/)
  })
  it('drops boozy stretch and dream drinks', () => {
    const boozy = drink([ing('lime_juice', 1), ing('ginger_beer', 3), ing('vodka', 2)])
    const r = checkResult({ drink: dry(), upgrade: { bottle_type: 'vodka', reason: 'x', drink: boozy }, dream: boozy }, owned, diet, true)
    expect(r.upgrade).toBeNull()
    expect(r.dream).toBeNull()
  })
  it('does not apply the rule to normal requests', () => {
    const r = checkResult({ drink: drink([ing('vodka', 2), ing('lime_juice', 1)]), upgrade: null }, ['vodka', 'lime_juice'], diet)
    expect(r.drink.ingredients).toHaveLength(2)
  })
})
