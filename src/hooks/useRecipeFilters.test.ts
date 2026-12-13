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
