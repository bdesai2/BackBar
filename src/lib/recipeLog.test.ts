import { describe, it, expect } from 'vitest'
import { testedLabel, madeLabel, lastMadeLabel, type LogEntry } from './recipeLog'

const entry = (over: Partial<LogEntry> = {}): LogEntry => ({ recipe_id: 'r', made_count: 1, last_made_at: '2026-12-10T12:00:00Z', rating: null, ...over })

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
