import { describe, it, expect } from 'vitest'
import { testedLabel, madeLabel, lastMadeLabel, type LogEntry } from './recipeLog'

const entry = (over: Partial<LogEntry> = {}): LogEntry => ({ recipe_id: 'r', made_count: 1, last_made_at: '2026-12-10T12:00:00Z', rating: null, is_favorite: false, want_to_try: false, ...over })

describe('recipe log labels', () => {
  it('only custom recipes are untested until made', () => {
    expect(testedLabel('custom', undefined)).toBe('Untested')
    expect(testedLabel('custom', entry())).toBe('Tested')
    expect(testedLabel('custom', entry({ rating: 4 }))).toBe('Tested · ★★★★')
    expect(testedLabel('classic', undefined)).toBeNull()
    expect(testedLabel('modern', entry())).toBeNull()
  })
  it('counts how often it was made', () => {
    expect(madeLabel(undefined)).toBeNull()
    expect(madeLabel(entry())).toBe('Made once')
    expect(madeLabel(entry({ made_count: 3 }))).toBe('Made 3 times')
  })
  it('says when it was last made', () => {
    const now = new Date('2026-12-15T12:00:00Z')
    expect(lastMadeLabel(entry({ last_made_at: '2026-12-15T08:00:00Z' }), now)).toBe('today')
    expect(lastMadeLabel(entry({ last_made_at: '2026-12-14T08:00:00Z' }), now)).toBe('yesterday')
    expect(lastMadeLabel(entry(), now)).toBe('5 days ago')
  })
})

import { matchesMine, parseMine, isMade } from './recipeLog'

describe('favorites and "My drinks" filters', () => {
  it('a favorited drink that was never made is not "made" and stays untested', () => {
    const fav = entry({ made_count: 0, last_made_at: null, is_favorite: true })
    expect(isMade(fav)).toBe(false)
    expect(testedLabel('custom', fav)).toBe('Untested')
    expect(madeLabel(fav)).toBeNull()
    expect(lastMadeLabel(fav)).toBeNull()
  })
  it('no filter selected lets everything through', () => {
    expect(matchesMine(undefined, [])).toBe(true)
    expect(matchesMine(entry(), [])).toBe(true)
  })
  it('each filter matches its own kind of drink', () => {
    expect(matchesMine(entry(), ['made'])).toBe(true)
    expect(matchesMine(entry({ made_count: 0, last_made_at: null }), ['made'])).toBe(false)
    expect(matchesMine(entry({ is_favorite: true }), ['favorites'])).toBe(true)
    expect(matchesMine(entry(), ['favorites'])).toBe(false)
    expect(matchesMine(entry({ want_to_try: true }), ['wantToTry'])).toBe(true)
    expect(matchesMine(entry({ rating: 4 }), ['topRated'])).toBe(true)
    expect(matchesMine(entry({ rating: 3 }), ['topRated'])).toBe(false)
    expect(matchesMine(undefined, ['made'])).toBe(false)
  })
  it('several filters match any of them', () => {
    expect(matchesMine(entry({ is_favorite: true, made_count: 0, last_made_at: null }), ['made', 'favorites'])).toBe(true)
    expect(matchesMine(entry({ made_count: 0, last_made_at: null }), ['made', 'favorites'])).toBe(false)
  })
  it('reads the filters from the address and ignores junk', () => {
    expect(parseMine('made,favorites')).toEqual(['made', 'favorites'])
    expect(parseMine('made,<script>,nope')).toEqual(['made'])
    expect(parseMine(null)).toEqual([])
  })
})
