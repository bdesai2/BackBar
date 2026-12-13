import { describe, it, expect } from 'vitest'
import { normalizeGenericType, searchProducts, groupByCategory, mixerProduct } from './inventory'
import type { Product } from './matching'

const p = (id: string, brand: string, name: string, generic_type: string, category: Product['category']): Product => ({
  id,
  created_at: '2024-01-01',
  brand,
  name,
  generic_type,
  category,
  abv: 40,
  upc: null,
  confirmed: true,
})

const catalog = [
  p('1', 'Leñez', 'Curaçao Blue', 'triple_sec', 'liqueur'),
  p('2', 'Mr. Stacks', 'Amaretto', 'amaretto', 'liqueur'),
  p('3', 'Monkey Shoulder', 'Monkey Shoulder', 'blended_malt_scotch', 'spirit'),
  p('4', 'Angostura', 'Aromatic Bitters', 'angostura_aromatic', 'bitter'),
]

describe('normalizeGenericType', () => {
  it('lowercases, strips accents and joins with underscores', () => {
    expect(normalizeGenericType('Triple Sec')).toBe('triple_sec')
    expect(normalizeGenericType('  Curaçao-Blue! ')).toBe('curacao_blue')
  })

  it('returns empty string for punctuation only', () => {
    expect(normalizeGenericType('  --  ')).toBe('')
  })
})

describe('searchProducts', () => {
  it('matches on brand, name or generic type, ignoring accents and case', () => {
    expect(searchProducts(catalog, 'curacao').map((x) => x.id)).toEqual(['1'])
    expect(searchProducts(catalog, 'TRIPLE sec').map((x) => x.id)).toEqual(['1'])
    expect(searchProducts(catalog, 'stacks').map((x) => x.id)).toEqual(['2'])
  })

  it('requires every word to match', () => {
    expect(searchProducts(catalog, 'monkey amaretto')).toEqual([])
  })

  it('returns nothing for an empty query and respects the limit', () => {
    expect(searchProducts(catalog, '   ')).toEqual([])
    expect(searchProducts(catalog, 'a', 2)).toHaveLength(2)
  })
})

describe('groupByCategory', () => {
  it('orders groups by category and skips empty ones', () => {
    const groups = groupByCategory(catalog.map((product) => ({ product })))
    expect(groups.map((g) => g.category)).toEqual(['spirit', 'liqueur', 'bitter'])
  })

  it('sorts items within a group by brand and name', () => {
    const [, liqueurs] = groupByCategory(catalog.map((product) => ({ product })))
    expect(liqueurs.items.map((i) => i.product.id)).toEqual(['1', '2'])
  })
})

describe('juices and sodas', () => {
  const p = (generic_type: string, category: string, brand = 'b') =>
    ({ product: { id: generic_type, brand, name: generic_type, generic_type, category } }) as any

  it('puts them in their own group, between syrups/wine and other', () => {
    const groups = groupByCategory([p('gin', 'spirit'), p('orange_juice', 'other'), p('mystery', 'other')])
    expect(groups.map((g) => g.category)).toEqual(['spirit', 'mixer', 'other'])
  })
  it('builds a quick-add product with abv 0 so the catalog key stays unique', () => {
    expect(mixerProduct('cola', 'Cola')).toEqual({ brand: 'Mixer', name: 'Cola', generic_type: 'cola', category: 'other', abv: 0 })
  })
})
