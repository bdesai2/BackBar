import { describe, it, expect } from 'vitest'
import { renderHook } from '@testing-library/react'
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
