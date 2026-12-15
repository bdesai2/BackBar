import { describe, it, expect } from 'vitest'
import { LIMITS, WINDOW_HOURS, limitMessage } from '../../supabase/functions/_shared/limits'

describe('AI daily limits', () => {
  it('uses the agreed caps', () => {
    expect(LIMITS).toEqual({ 'create-drink': 20, 'import-recipe': 30, 'scan-bottles': 30 })
    expect(WINDOW_HOURS).toBe(24)
  })
  it('tells the user what ran out and when to come back', () => {
    expect(limitMessage('create-drink')).toBe('You have used all 20 drink creations for today. Try again tomorrow.')
    expect(limitMessage('import-recipe')).toContain('30 recipe imports')
    expect(limitMessage('scan-bottles')).toContain('30 bottle scans')
  })
})
