import { describe, it, expect } from 'vitest'
import { signalWeight, buildTasteProfile, tasteScore, hasTaste } from './taste'
import type { LogEntry } from './recipeLog'
import type { RecipeWithIngredients } from './matching'

const entry = (recipe_id: string, over: Partial<LogEntry> = {}): LogEntry => ({
  recipe_id, made_count: 0, last_made_at: null, rating: null, is_favorite: false, want_to_try: false, ...over,
})
const mk = (id: string, flavors: string[], types: string[]): RecipeWithIngredients =>
  ({
    id, name: id, kind: 'classic', flavors,
    ingredients: types.map((generic_type, i) => ({ id: id + i, recipe_id: id, generic_type, amount: 1.5, unit: 'oz', optional: false })),
  }) as unknown as RecipeWithIngredients

const bitter = mk('neg', ['bitter', 'boozy'], ['gin', 'campari', 'sweet_vermouth'])
const bitter2 = mk('boul', ['bitter'], ['bourbon_or_rye', 'campari', 'sweet_vermouth'])
const bitter3 = mk('amer', ['bitter', 'herbal'], ['bourbon_or_rye', 'amaro'])
const fruity = mk('daq', ['fruity', 'citrus'], ['rum', 'lime_juice', 'simple_syrup'])

describe('signalWeight', () => {
  it('learns nothing without history', () => expect(signalWeight(undefined)).toBe(0))
  it('favorites and high ratings count for, low ratings against', () => {
    expect(signalWeight(entry('x', { is_favorite: true }))).toBeGreaterThan(0)
    expect(signalWeight(entry('x', { made_count: 1, rating: 5 }))).toBeGreaterThan(signalWeight(entry('x', { made_count: 1, rating: 4 })))
    expect(signalWeight(entry('x', { made_count: 1, rating: 1 }))).toBeLessThan(0)
    expect(signalWeight(entry('x', { made_count: 1, rating: 3 }))).toBe(0)
  })
  it('making a drink without rating it is a weak positive', () => {
    const w = signalWeight(entry('x', { made_count: 2 }))
    expect(w).toBeGreaterThan(0)
    expect(w).toBeLessThan(signalWeight(entry('x', { want_to_try: true })) + 1)
  })
})

describe('taste profile', () => {
  const recipes = [bitter, bitter2, bitter3, fruity]
  const log = new Map([
    ['neg', entry('neg', { is_favorite: true })],
    ['boul', entry('boul', { made_count: 1, rating: 5 })],
    ['amer', entry('amer', { want_to_try: true })],
    ['daq', entry('daq', { made_count: 1, rating: 1 })],
  ])
  it('has too little to go on until a few drinks carry a signal', () => {
    expect(hasTaste(buildTasteProfile(recipes, new Map([['neg', entry('neg', { is_favorite: true })]])))).toBe(false)
    expect(hasTaste(buildTasteProfile(recipes, log))).toBe(true)
  })
  it('finds the flavors and bottles the user likes, and leaves out mixers', () => {
    const p = buildTasteProfile(recipes, log)
    expect(p.topFlavors[0]).toBe('bitter')
    expect(p.topIngredients[0]).toBe('campari')
    expect(p.topIngredients).not.toContain('lime_juice')
    expect(p.topFlavors).not.toContain('fruity')
  })
  it('scores a drink like the liked ones above one like the disliked one', () => {
    const p = buildTasteProfile(recipes, log)
    const newBitter = mk('new', ['bitter'], ['gin', 'campari'])
    expect(tasteScore(newBitter, p)).toBeGreaterThan(0)
    expect(tasteScore(fruity, p)).toBeLessThan(0)
  })
  it('scores everything 0 when there is no taste yet', () => {
    expect(tasteScore(bitter, buildTasteProfile(recipes, new Map()))).toBe(0)
  })
})
