import { describe, it, expect } from 'vitest'
import { formatAmount, formatFraction, ingredientLabel, recipeImageUrl } from './units'

describe('formatFraction', () => {
  it('uses unicode fractions to the nearest eighth', () => {
    expect(formatFraction(0.75)).toBe('¾')
    expect(formatFraction(1.5)).toBe('1½')
    expect(formatFraction(1.25)).toBe('1¼')
    expect(formatFraction(2)).toBe('2')
    expect(formatFraction(0.67)).toBe('⅝')
  })
})

describe('formatAmount', () => {
  it('shows oz as fractions, not 0.8', () => {
    expect(formatAmount(0.75, 'oz', 'oz')).toBe('¾ oz')
    expect(formatAmount(1.5, 'oz', 'oz')).toBe('1½ oz')
  })
  it('converts oz to bartender-friendly ml', () => {
    expect(formatAmount(1.5, 'oz', 'ml')).toBe('45 ml')
    expect(formatAmount(1, 'oz', 'ml')).toBe('30 ml')
    expect(formatAmount(0.75, 'oz', 'ml')).toBe('22.5 ml')
    expect(formatAmount(0.5, 'oz', 'ml')).toBe('15 ml')
  })
  it('scales before converting', () => {
    expect(formatAmount(1.5, 'oz', 'oz', 4)).toBe('6 oz')
    expect(formatAmount(1.5, 'oz', 'ml', 8)).toBe('355 ml')
  })
  it('never converts counted units and pluralizes them', () => {
    expect(formatAmount(1, 'dash', 'ml')).toBe('1 dash')
    expect(formatAmount(2, 'dash', 'ml')).toBe('2 dashes')
    expect(formatAmount(2, 'tsp', 'oz')).toBe('2 tsp')
    expect(formatAmount(3, 'ea', 'oz')).toBe('3')
    expect(formatAmount(1, 'barspoon', 'oz', 2)).toBe('2 bar spoons')
  })
  it('handles top-up and missing amounts', () => {
    expect(formatAmount(1, 'top', 'oz')).toBe('Top up')
    expect(formatAmount(null, 'oz', 'oz')).toBe('To taste')
  })
})

describe('ingredientLabel', () => {
  it('humanizes slugs and uses overrides', () => {
    expect(ingredientLabel('lemon_juice')).toBe('Lemon juice')
    expect(ingredientLabel('bourbon_or_rye')).toBe('Bourbon or rye')
    expect(ingredientLabel('angostura_aromatic')).toBe('Angostura bitters')
    expect(ingredientLabel('creme_de_cacao')).toBe('Crème de cacao')
  })
})

describe('recipeImageUrl', () => {
  it('maps the legacy seed paths to the served folder', () => {
    expect(recipeImageUrl('docs/prototype/img/godfather.jpg')).toBe('/img/recipes/godfather.jpg')
    expect(recipeImageUrl('docs/img/toki.jpg')).toBe('/img/recipes/toki.jpg')
  })
  it('leaves served and absolute URLs alone, and handles none', () => {
    expect(recipeImageUrl('/img/recipes/x.jpg')).toBe('/img/recipes/x.jpg')
    expect(recipeImageUrl('https://cdn.example.com/x.jpg')).toBe('https://cdn.example.com/x.jpg')
    expect(recipeImageUrl(null)).toBeNull()
  })
})
