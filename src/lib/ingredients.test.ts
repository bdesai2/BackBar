import { describe, it, expect } from 'vitest'
import { extraIngredients, isTrackedType, SODA_TYPES, JUICE_TYPES, BREW_TYPES, violatesPrefs, ownedTypeSet, UNTRACKED_TYPES } from './ingredients'
import { canMakeRecipe, matchRecipes, missingIngredientsForRecipe, type Product, type RecipeWithIngredients } from './matching'

const product = (generic_type: string): Product => ({
  id: generic_type, created_at: '', brand: 'B', name: 'N', generic_type,
  category: 'spirit', abv: 40, upc: null, confirmed: true,
})

const recipe = (types: [string, boolean?][]): RecipeWithIngredients =>
  ({
    id: 'r', name: 'R', kind: 'classic',
    ingredients: types.map(([generic_type, optional], i) => ({
      id: String(i), created_at: '', recipe_id: 'r', generic_type, amount: 1, unit: 'oz', optional: !!optional,
    })),
  }) as unknown as RecipeWithIngredients

describe('isTrackedType', () => {
  it('treats sugar, syrups, eggs, dairy and pantry items as untracked', () => {
    for (const t of ['simple_syrup', 'sugar', 'lemon_juice', 'lime_juice', 'egg_white', 'cream', 'mint', 'ice']) {
      expect(isTrackedType(t)).toBe(false)
    }
  })
  it('treats sodas and juices like bottles', () => {
    for (const t of [...SODA_TYPES, ...JUICE_TYPES, ...BREW_TYPES]) expect(isTrackedType(t), t).toBe(true)
  })
  it('treats bottles and unknown types as tracked', () => {
    for (const t of ['gin', 'amaretto', 'angostura_aromatic', 'agave_nectar', 'some_new_liqueur']) {
      expect(isTrackedType(t)).toBe(true)
    }
  })
  it('only has lowercase snake_case slugs', () => {
    for (const t of UNTRACKED_TYPES) expect(t).toMatch(/^[a-z0-9_]+$/)
  })
})

describe('matching ignores untracked ingredients', () => {
  const highball = recipe([['japanese_whisky'], ['club_soda'], ['simple_syrup'], ['mint']])

  it('can make a highball with the whisky and the soda owned', () => {
    expect(canMakeRecipe([product('japanese_whisky'), product('club_soda')], highball)).toBe(true)
    expect(canMakeRecipe([product('japanese_whisky')], highball)).toBe(false)
  })
  it('still requires the tracked bottle', () => {
    expect(canMakeRecipe([product('gin')], highball)).toBe(false)
    expect(missingIngredientsForRecipe([product('gin')], highball).map((i) => i.generic_type)).toEqual(['japanese_whisky', 'club_soda'])
  })
  it('counts only tracked gaps for one-away', () => {
    const sour = recipe([['gin'], ['triple_sec'], ['orange_juice'], ['simple_syrup']])
    expect(matchRecipes([product('gin'), product('orange_juice')], [sour]).oneAwayFrom).toHaveLength(1)
    expect(matchRecipes([product('gin')], [sour]).impossible).toHaveLength(1)
  })
})

describe('violatesPrefs', () => {
  const sour = recipe([['gin'], ['lemon_juice'], ['egg_white']])
  const optionalEgg = recipe([['gin'], ['lemon_juice'], ['egg_white', true]])
  const cream = recipe([['coffee_liqueur'], ['vodka'], ['cream']])
  const coconut = recipe([['rum'], ['coconut_milk']])

  it('blocks required egg and dairy when avoided', () => {
    expect(violatesPrefs(sour.ingredients, { no_egg: true, no_dairy: true })).toBe(true)
    expect(violatesPrefs(cream.ingredients, { no_egg: true, no_dairy: true })).toBe(true)
  })
  it('allows them when the user does not avoid them', () => {
    expect(violatesPrefs(sour.ingredients, { no_egg: false, no_dairy: true })).toBe(false)
    expect(violatesPrefs(cream.ingredients, { no_egg: true, no_dairy: false })).toBe(false)
  })
  it('ignores optional egg and treats coconut milk as dairy-free', () => {
    expect(violatesPrefs(optionalEgg.ingredients, { no_egg: true, no_dairy: true })).toBe(false)
    expect(violatesPrefs(coconut.ingredients, { no_egg: true, no_dairy: true })).toBe(false)
  })
})

describe('stand-ins', () => {
  it('lets Scotch types satisfy scotch_whisky but not Japanese whisky', () => {
    expect(ownedTypeSet(['blended_malt_scotch']).has('scotch_whisky')).toBe(true)
    expect(ownedTypeSet(['single_malt_scotch']).has('scotch_whisky')).toBe(true)
    expect(ownedTypeSet(['japanese_whisky']).has('scotch_whisky')).toBe(false)
  })
  it('lets bourbon or rye satisfy "bourbon or rye" and any brandy satisfy cognac_or_brandy', () => {
    expect(ownedTypeSet(['rye_whiskey']).has('bourbon_or_rye')).toBe(true)
    expect(ownedTypeSet(['cognac']).has('cognac_or_brandy')).toBe(true)
  })
  it('never lets flavored spirits stand in for the plain spirit', () => {
    const owned = ownedTypeSet(['flavored_tequila', 'flavored_vodka', 'flavored_whiskey'])
    for (const t of ['tequila', 'vodka', 'bourbon_or_rye', 'scotch_whisky']) expect(owned.has(t)).toBe(false)
  })
  it('is used by matching', () => {
    const scotchSour = recipe([['scotch_whisky'], ['orange_juice']])
    expect(canMakeRecipe([product('blended_malt_scotch'), product('orange_juice')], scotchSour)).toBe(true)
    expect(canMakeRecipe([product('japanese_whisky'), product('orange_juice')], scotchSour)).toBe(false)
  })
  it('any orange bitters cover Angostura orange', () => {
    expect(canMakeRecipe([product('orange_bitters')], recipe([['angostura_orange']]))).toBe(true)
  })
  it('soda water and club soda cover each other', () => {
    const r = recipe([['gin'], ['soda_water']])
    expect(canMakeRecipe([product('gin'), product('club_soda')], r)).toBe(true)
  })
})

describe('extraIngredients', () => {
  const ing = (generic_type: string, optional = false) => ({ generic_type, optional })
  it('lists untracked required ingredients once, in order, skipping ice and water', () => {
    expect(extraIngredients([ing('rum'), ing('mint'), ing('sugar'), ing('mint'), ing('ice'), ing('water'), ing('lime_juice')]))
      .toEqual(['mint', 'sugar', 'lime_juice'])
  })
  it('skips optional and bottle ingredients', () => {
    expect(extraIngredients([ing('gin'), ing('sugar', true), ing('dry_vermouth')])).toEqual([])
  })
})
