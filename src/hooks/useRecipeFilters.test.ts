import { describe, it, expect } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useRecipeFilters } from './useRecipeFilters'
import type { RecipeWithIngredients } from '../lib/matching'

const mk = (id: string, types: string[]): RecipeWithIngredients =>
  ({
    id, name: id, kind: 'classic',
    ingredients: types.map((generic_type) => ({ generic_type, optional: false })),
  }) as unknown as RecipeWithIngredients

const recipes = [mk('Negroni', ['gin', 'campari']), mk('Ramos Fizz', ['gin', 'egg_white', 'cream']), mk('Alexander', ['cognac_or_brandy', 'cream'])]
const none = new Set<string>()

describe('useRecipeFilters diet prefs', () => {
  it('hides egg and dairy recipes and reports how many', () => {
    const { result } = renderHook(() => useRecipeFilters(recipes, none, none, { no_egg: true, no_dairy: true }))
    expect(result.current.filtered.map((r) => r.id)).toEqual(['Negroni'])
    expect(result.current.hiddenByPrefs).toBe(2)
  })
  it('can allow dairy but still hide egg', () => {
    const { result } = renderHook(() => useRecipeFilters(recipes, none, none, { no_egg: true, no_dairy: false }))
    expect(result.current.filtered.map((r) => r.id)).toEqual(['Negroni', 'Alexander'])
  })
  it('shows everything when no preferences are set', () => {
    const { result } = renderHook(() => useRecipeFilters(recipes, none, none, { no_egg: false, no_dairy: false }))
    expect(result.current.filtered).toHaveLength(3)
    expect(result.current.hiddenByPrefs).toBe(0)
  })
})

describe('useRecipeFilters strength', () => {
  const ing = (generic_type: string, amount: number) => ({ generic_type, amount, unit: 'oz', optional: false })
  const drinks = [
    { ...mk('Martini', []), ingredients: [ing('gin', 2.5), ing('dry_vermouth', 0.5)] },
    { ...mk('Mimosa', []), ingredients: [ing('orange_juice', 2), ing('sparkling_wine', 2)] },
    { ...mk('Virgin', []), ingredients: [ing('cranberry_juice', 3)] },
  ] as unknown as RecipeWithIngredients[]

  it('shows only the selected strengths', () => {
    const r = renderHook(() => useRecipeFilters(drinks, none, none))
    expect(r.result.current.filtered).toHaveLength(3)
    act(() => r.result.current.setFilters((f) => ({ ...f, strengths: ['Strong'] })))
    expect(r.result.current.filtered.map((x) => x.name)).toEqual(['Martini'])
    act(() => r.result.current.setFilters((f) => ({ ...f, strengths: ['Light', 'Non-alcoholic'] })))
    expect(r.result.current.filtered.map((x) => x.name)).toEqual(['Mimosa', 'Virgin'])
  })
})

describe('useRecipeFilters flavor, colour and country', () => {
  const tagged = [
    { ...mk('Negroni', ['gin']), flavors: ['bitter'], color: 'red', origin_country: 'Italy' },
    { ...mk('Mojito', ['rum']), flavors: ['herbal', 'citrus'], color: 'green', origin_country: 'Cuba' },
    { ...mk('Daiquiri', ['rum']), flavors: ['citrus'], color: 'clear', origin_country: 'Cuba' },
  ] as unknown as RecipeWithIngredients[]
  const names = (r: { result: { current: { filtered: RecipeWithIngredients[] } } }) => r.result.current.filtered.map((x) => x.name)

  it('narrows by flavor, colour and country together', () => {
    const r = renderHook(() => useRecipeFilters(tagged, none, none))
    expect(names(r)).toHaveLength(3)
    act(() => r.result.current.setFilters((f) => ({ ...f, countries: ['Cuba'] })))
    expect(names(r)).toEqual(['Mojito', 'Daiquiri'])
    act(() => r.result.current.setFilters((f) => ({ ...f, flavors: ['herbal'] })))
    expect(names(r)).toEqual(['Mojito'])
    act(() => r.result.current.setFilters((f) => ({ ...f, colors: ['clear'] })))
    expect(names(r)).toEqual([])
  })
})

describe('useRecipeFilters ingredient and My drinks', () => {
  const allOk = { no_egg: false, no_dairy: false }
  const entry = (over: object) => ({ recipe_id: 'x', made_count: 0, last_made_at: null, rating: null, is_favorite: false, want_to_try: false, ...over })

  it('keeps only drinks that use the chosen ingredient', () => {
    const { result } = renderHook(() => useRecipeFilters(recipes, none, none, allOk))
    act(() => result.current.setFilters((f) => ({ ...f, ingredient: 'cream' })))
    expect(result.current.filtered.map((r) => r.id)).toEqual(['Ramos Fizz', 'Alexander'])
  })
  it('filters by the user\'s own history', () => {
    const log = new Map<string, any>([
      ['Negroni', entry({ made_count: 2, rating: 5 })],
      ['Alexander', entry({ is_favorite: true })],
    ])
    const { result } = renderHook(() => useRecipeFilters(recipes, none, none, allOk, log))
    act(() => result.current.setFilters((f) => ({ ...f, mine: ['favorites'] })))
    expect(result.current.filtered.map((r) => r.id)).toEqual(['Alexander'])
    act(() => result.current.setFilters((f) => ({ ...f, mine: ['topRated'] })))
    expect(result.current.filtered.map((r) => r.id)).toEqual(['Negroni'])
    act(() => result.current.setFilters((f) => ({ ...f, mine: ['made', 'favorites'] })))
    expect(result.current.filtered.map((r) => r.id)).toEqual(['Negroni', 'Alexander'])
  })
  it('combines with the ingredient filter', () => {
    const log = new Map<string, any>([['Negroni', entry({ made_count: 1 })], ['Ramos Fizz', entry({ made_count: 1 })]])
    const { result } = renderHook(() => useRecipeFilters(recipes, none, none, allOk, log))
    act(() => result.current.setFilters((f) => ({ ...f, mine: ['made'], ingredient: 'campari' })))
    expect(result.current.filtered.map((r) => r.id)).toEqual(['Negroni'])
  })
})
