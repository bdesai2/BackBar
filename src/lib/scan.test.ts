import { describe, it, expect } from 'vitest'
import { sanitizeScanResult, needsReview, matchToCatalog, type ScannedBottle } from './scan'
import type { Product } from './matching'

const bottle = (over: Partial<ScannedBottle> = {}): ScannedBottle => ({
  brand: 'Cointreau',
  name: 'Orange Liqueur',
  generic_type: 'triple_sec',
  category: 'liqueur',
  abv: 40,
  confidence: 0.95,
  notes: '',
  ...over,
})

const product = (id: string, brand: string, name: string): Product => ({
  id, created_at: '', brand, name, generic_type: 'x', category: 'liqueur', abv: 40, upc: null, confirmed: true,
})

describe('sanitizeScanResult', () => {
  it('returns [] for malformed input', () => {
    expect(sanitizeScanResult(null)).toEqual([])
    expect(sanitizeScanResult({})).toEqual([])
    expect(sanitizeScanResult({ bottles: 'nope' })).toEqual([])
  })

  it('cleans fields: trims, slugs the type, clamps confidence, rejects bad abv/category', () => {
    const [b] = sanitizeScanResult({
      bottles: [{ brand: ' Cointreau ', name: 'Liqueur', generic_type: 'Triple Sec', category: 'nonsense', abv: 400, confidence: 7, notes: 5 }],
    })
    expect(b).toEqual({
      brand: 'Cointreau', name: 'Liqueur', generic_type: 'triple_sec', category: 'other', abv: null, confidence: 1, notes: '',
    })
  })

  it('drops non-object entries and treats missing confidence as 0', () => {
    const result = sanitizeScanResult({ bottles: ['x', null, { brand: 'A', name: 'B' }] })
    expect(result).toHaveLength(1)
    expect(result[0].confidence).toBe(0)
  })
})

describe('needsReview', () => {
  it('passes a confident, fully-read bottle', () => {
    expect(needsReview(bottle())).toBe(false)
  })

  it('flags low confidence, missing brand/name, or missing type', () => {
    expect(needsReview(bottle({ confidence: 0.79 }))).toBe(true)
    expect(needsReview(bottle({ brand: '' }))).toBe(true)
    expect(needsReview(bottle({ name: '' }))).toBe(true)
    expect(needsReview(bottle({ generic_type: '' }))).toBe(true)
  })
})

describe('matchToCatalog', () => {
  const catalog = [product('1', 'Leñez', 'Curaçao Blue'), product('2', 'Mr. Stacks', 'Amaretto'), product('3', 'Mr. Stacks', 'Sour Apple Schnapps')]

  it('matches exact brand + name, ignoring case and accents', () => {
    expect(matchToCatalog(bottle({ brand: 'LENEZ', name: 'curacao blue' }), catalog)?.id).toBe('1')
  })

  it('matches when one name contains the other, within the same brand', () => {
    expect(matchToCatalog(bottle({ brand: 'Mr Stacks', name: 'Amaretto Liqueur' }), catalog)?.id).toBe('2')
  })

  it('never matches across brands or when brand/name is unreadable', () => {
    expect(matchToCatalog(bottle({ brand: 'Other', name: 'Amaretto' }), catalog)).toBeNull()
    expect(matchToCatalog(bottle({ brand: '', name: 'Amaretto' }), catalog)).toBeNull()
    expect(matchToCatalog(bottle({ brand: 'Mr. Stacks', name: '' }), catalog)).toBeNull()
  })

  it('does not confuse two products from the same brand', () => {
    expect(matchToCatalog(bottle({ brand: 'Mr. Stacks', name: 'Sour Apple Schnapps' }), catalog)?.id).toBe('3')
  })
})
