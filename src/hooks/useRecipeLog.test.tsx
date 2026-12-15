import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'

const mocks = vi.hoisted(() => ({ rows: [] as unknown[], insert: vi.fn(), update: vi.fn() }))
vi.mock('../lib/supabase', () => {
  const chain = (result: () => unknown) => {
    const c: any = { eq: () => c, then: (res: (v: unknown) => unknown) => Promise.resolve(result()).then(res) }
    return c
  }
  return {
    supabase: {
      from: () => ({
        select: () => chain(() => ({ data: mocks.rows, error: null })),
        insert: (v: unknown) => chain(() => mocks.insert(v)),
        update: (v: unknown) => chain(() => mocks.update(v)),
      }),
    },
  }
})

import { useRecipeLog } from './useRecipeLog'

beforeEach(() => {
  mocks.rows = []
  mocks.insert.mockReset().mockReturnValue({ error: null })
  mocks.update.mockReset().mockReturnValue({ error: null })
})

describe('useRecipeLog', () => {
  it('records a first make with an insert, then counts later ones with an update', async () => {
    const { result } = renderHook(() => useRecipeLog('u1'))
    await waitFor(() => expect(result.current.log.size).toBe(0))
    await act(() => result.current.markMade('r1'))
    expect(mocks.insert).toHaveBeenCalledWith(expect.objectContaining({ user_id: 'u1', recipe_id: 'r1', made_count: 1 }))
    expect(result.current.log.get('r1')?.made_count).toBe(1)
    await act(() => result.current.markMade('r1'))
    expect(mocks.update).toHaveBeenCalledWith(expect.objectContaining({ made_count: 2 }))
    expect(result.current.log.get('r1')?.made_count).toBe(2)
  })
  it('rates a recipe you have made, and ignores ratings out of range or before making it', async () => {
    mocks.rows = [{ recipe_id: 'r1', made_count: 1, last_made_at: '2026-12-10T00:00:00Z', rating: null, is_favorite: false, want_to_try: false }]
    const { result } = renderHook(() => useRecipeLog('u1'))
    await waitFor(() => expect(result.current.log.size).toBe(1))
    await act(() => result.current.rate('r1', 5))
    expect(mocks.update).toHaveBeenCalledWith({ rating: 5 })
    expect(result.current.log.get('r1')?.rating).toBe(5)
    mocks.update.mockClear()
    await act(() => result.current.rate('r1', 9))
    await act(() => result.current.rate('never-made', 3))
    expect(mocks.update).not.toHaveBeenCalled()
  })
  it('undoes the change and shows the error when saving fails', async () => {
    mocks.insert.mockReturnValue({ error: { message: 'nope' } })
    const { result } = renderHook(() => useRecipeLog('u1'))
    await waitFor(() => expect(result.current.log.size).toBe(0))
    await act(() => result.current.markMade('r1'))
    expect(result.current.log.has('r1')).toBe(false)
    expect(result.current.error).toBe('nope')
  })
  it('favorites a drink that was never made: creates a row with a made count of 0', async () => {
    const { result } = renderHook(() => useRecipeLog('u1'))
    await waitFor(() => expect(result.current.log.size).toBe(0))
    await act(() => result.current.toggleFavorite('r9'))
    expect(mocks.insert).toHaveBeenCalledWith(expect.objectContaining({ user_id: 'u1', recipe_id: 'r9', made_count: 0, is_favorite: true }))
    expect(result.current.log.get('r9')?.is_favorite).toBe(true)
    await act(() => result.current.toggleFavorite('r9'))
    expect(mocks.update).toHaveBeenCalledWith({ is_favorite: false })
    expect(result.current.log.get('r9')?.is_favorite).toBe(false)
  })
  it('will not rate a drink that has only been favorited', async () => {
    const { result } = renderHook(() => useRecipeLog('u1'))
    await waitFor(() => expect(result.current.log.size).toBe(0))
    await act(() => result.current.toggleWantToTry('r9'))
    mocks.update.mockClear()
    await act(() => result.current.rate('r9', 5))
    expect(mocks.update).not.toHaveBeenCalled()
  })
  it('making a favorited drink counts the first time', async () => {
    mocks.rows = [{ recipe_id: 'r1', made_count: 0, last_made_at: null, rating: null, is_favorite: true, want_to_try: false }]
    const { result } = renderHook(() => useRecipeLog('u1'))
    await waitFor(() => expect(result.current.log.size).toBe(1))
    await act(() => result.current.markMade('r1'))
    expect(mocks.update).toHaveBeenCalledWith(expect.objectContaining({ made_count: 1 }))
    expect(result.current.log.get('r1')?.is_favorite).toBe(true)
  })
})
