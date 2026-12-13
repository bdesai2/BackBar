import { describe, it, expect } from 'vitest'
import { matchesTags, countriesIn, NO_TAG_FILTERS } from './recipeTags'

const negroni = { flavors: ['bitter', 'herbal'], color: 'red', origin_country: 'Italy' }
const mojito = { flavors: ['herbal', 'citrus'], color: 'green', origin_country: 'Cuba' }
const custom = { flavors: ['nutty'], color: 'amber', origin_country: null }

describe('matchesTags', () => {
  it('passes everything when nothing is selected', () => {
    expect(matchesTags(negroni, NO_TAG_FILTERS)).toBe(true)
    expect(matchesTags({}, NO_TAG_FILTERS)).toBe(true)
  })
  it('matches any selected flavor', () => {
    const f = { ...NO_TAG_FILTERS, flavors: ['citrus', 'smoky'] }
    expect(matchesTags(mojito, f)).toBe(true)
    expect(matchesTags(negroni, f)).toBe(false)
  })
  it('combines flavor, colour and country with AND', () => {
    const f = { flavors: ['herbal'], colors: ['red'], countries: ['Italy'] }
    expect(matchesTags(negroni, f)).toBe(true)
    expect(matchesTags(mojito, f)).toBe(false)
  })
  it('hides recipes with no colour or country when those filters are on', () => {
    expect(matchesTags(custom, { ...NO_TAG_FILTERS, countries: ['Italy'] })).toBe(false)
    expect(matchesTags({ flavors: [] }, { ...NO_TAG_FILTERS, colors: ['red'] })).toBe(false)
  })
})

describe('countriesIn', () => {
  it('lists distinct countries alphabetically, skipping blanks', () => {
    expect(countriesIn([negroni, mojito, custom, { origin_country: 'Cuba' }])).toEqual(['Cuba', 'Italy'])
  })
})
