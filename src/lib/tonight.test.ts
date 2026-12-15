import { describe, it, expect } from 'vitest'
import { rankTonight } from './tonight'
import { buildTasteProfile } from './taste'
import type { LogEntry } from './recipeLog'
import type { RecipeWithIngredients } from './matching'

const entry = (recipe_id: string, over: Partial<LogEntry> = {}): LogEntry => ({
  recipe_id, made_count: 0, last_made_at: null, rating: null, is_favorite: false, want_to_try: false, ...over,
})
const mk = (id: string, flavors: string[], types: string[], amount = 1.5): RecipeWithIngredients =>
  ({
    id, name: id, kind: 'classic', flavors,
    ingredients: types.map((generic_type, i) => ({ id: id + i, recipe_id: id, generic_type, amount, unit: 'oz', optional: false })),
  }) as unknown as RecipeWithIngredients

const now = new Date('2026-12-15T12:00:00Z')
const neg = mk('neg', ['bitter'], ['gin', 'campari', 'sweet_vermouth'])
const boul = mk('boul', ['bitter'], ['bourbon_or_rye', 'campari', 'sweet_vermouth'])
const amer = mk('amer', ['bitter'], ['bourbon_or_rye', 'amaro'])
const daq = mk('daq', ['fruity'], ['rum', 'lime_juice', 'simple_syrup'])
const ramos = mk('ramos', ['creamy'], ['gin', 'egg_white', 'cream'])
const all = [neg, boul, amer, daq, ramos]
const ids = (xs: RecipeWithIngredients[]) => new Set(xs.map((r) => r.id))
const run = (log: Map<string, LogEntry>, over = {}) =>
  rankTonight(all, { canMakeIds: ids(all), log, profile: buildTasteProfile(all, log), now, ...over })

describe('rankTonight', () => {
  it('only suggests drinks you can make now', () => {
    const picks = rankTonight(all, { canMakeIds: ids([daq]), log: new Map(), profile: buildTasteProfile(all, new Map()), now })
    expect(picks.map((p) => p.recipe.id)).toEqual(['daq'])
  })
  it('explains a pick even with no history', () => {
    const [first] = run(new Map())
    expect(first.reasons.length).toBeGreaterThan(0)
  })
  it('ranks drinks like your favorites first and says why', () => {
    const log = new Map([
      ['neg', entry('neg', { is_favorite: true, made_count: 3, last_made_at: '2026-11-01T00:00:00Z' })],
      ['boul', entry('boul', { made_count: 1, rating: 5, last_made_at: '2026-11-01T00:00:00Z' })],
      ['amer', entry('amer', { want_to_try: true })],
    ])
    const picks = run(log)
    expect(picks[0].recipe.id).not.toBe('daq')
    expect(picks[picks.length - 1].recipe.id).not.toBe('amer')
    const amerPick = picks.find((p) => p.recipe.id === 'amer')!
    expect(amerPick.reasons.join(' ')).toMatch(/Bitter, which you like|want-to-try/)
  })
  it('skips drinks rated one or two stars', () => {
    const log = new Map([['daq', entry('daq', { made_count: 1, rating: 2, last_made_at: '2026-11-01T00:00:00Z' })]])
    expect(run(log).map((p) => p.recipe.id)).not.toContain('daq')
  })
  it('puts back a drink made in the last few days', () => {
    const base = run(new Map()).map((p) => p.recipe.id)
    const log = new Map([[base[0], entry(base[0], { made_count: 1, last_made_at: '2026-12-14T20:00:00Z' })]])
    expect(run(log).map((p) => p.recipe.id)[0]).not.toBe(base[0])
  })
  it('respects the strength you ask for', () => {
    const picks = run(new Map(), { mood: 'Strong' })
    expect(picks.length).toBeGreaterThan(0)
    expect(picks.every((p) => p.recipe.id !== 'daq')).toBe(true)
  })
  it('leaves out egg and dairy drinks when asked to', () => {
    expect(run(new Map(), { diet: { no_egg: true, no_dairy: true } }).map((p) => p.recipe.id)).not.toContain('ramos')
    expect(run(new Map()).map((p) => p.recipe.id)).toContain('ramos')
  })
  it('gives the same answer twice on the same day', () => {
    expect(run(new Map()).map((p) => p.recipe.id)).toEqual(run(new Map()).map((p) => p.recipe.id))
  })
})
