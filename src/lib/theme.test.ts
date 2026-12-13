import { describe, it, expect } from 'vitest'
import { themeFor, rgbTriplet } from './theme'

describe('theme', () => {
  it('converts hex to an rgb triplet', () => {
    expect(rgbTriplet('#22d3ee')).toBe('34 211 238')
    expect(rgbTriplet('#ffffff')).toBe('255 255 255')
  })
  it('gives each area its own neon colour', () => {
    const mains = ['/recipes', '/inventory', '/scan', '/shopping', '/settings'].map((p) => themeFor(p).main)
    expect(new Set(mains).size).toBe(5)
  })
  it('lights Can make differently from Recipes', () => {
    expect(themeFor('/recipes', '?status=canMake').main).not.toBe(themeFor('/recipes').main)
  })
  it('falls back to a default for login and unknown routes', () => {
    expect(themeFor('/login')).toEqual(themeFor('/nope'))
  })
})
