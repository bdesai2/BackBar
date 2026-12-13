import { describe, it, expect } from 'vitest'
import { drinkStats, strengthLabel } from './nutrition'

const i = (generic_type: string, amount: number, unit = 'oz') => ({ generic_type, amount, unit })

describe('drinkStats', () => {
  it('rates a martini strong and a mimosa light', () => {
    const martini = drinkStats([i('gin', 2.5), i('dry_vermouth', 0.5)])!
    expect(martini.strength).toBe('Strong')
    expect(martini.abv).toBeGreaterThan(24)
    expect(martini.calories).toBeGreaterThan(140)
    expect(martini.calories).toBeLessThan(240)
    expect(drinkStats([i('orange_juice', 2), i('sparkling_wine', 2)])!.strength).toBe('Light')
  })
  it('counts sugar, juice and cream in calories', () => {
    const colada = drinkStats([i('rum', 1.5), i('coconut_cream', 1.5), i('pineapple_juice', 3)])!
    const rumOnly = drinkStats([i('rum', 1.5)])!
    expect(colada.calories).toBeGreaterThan(rumOnly.calories + 150)
  })
  it('is non-alcoholic for a mocktail and null with no measurable liquid', () => {
    expect(drinkStats([i('club_soda', 3), i('cranberry_juice', 2)])!.strength).toBe('Non-alcoholic')
    expect(drinkStats([{ generic_type: 'mint', amount: 1, unit: 'ea' }])).toBeNull()
  })
  it('ignores optional ingredients', () => {
    expect(drinkStats([i('gin', 2), { ...i('cream', 2), optional: true }])!.calories).toBe(drinkStats([i('gin', 2)])!.calories)
  })
  it('counts a bottle of wine, and gives calories for one glass of a batch', () => {
    const mulled = drinkStats([i('red_wine', 1, 'bottle'), i('agave_nectar', 3, 'tbsp'), { generic_type: 'clove', amount: 5, unit: 'ea' }])!
    expect(mulled.strength).toBe('Medium')
    expect(mulled.abv).toBeGreaterThan(9)
    expect(mulled.calories).toBeGreaterThan(100)
    expect(mulled.calories).toBeLessThan(250)
  })
  it('labels by strength band', () => {
    expect([0, 5, 12, 25].map(strengthLabel)).toEqual(['Non-alcoholic', 'Light', 'Medium', 'Strong'])
  })
})
