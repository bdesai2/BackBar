import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { LogEntry } from '../lib/recipeLog'

/** The signed-in user's "I made this" history and ratings, keyed by recipe id. */
export function useRecipeLog(userId: string | null) {
  const [log, setLog] = useState<Map<string, LogEntry>>(new Map())
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!userId) return
    let live = true
    supabase
      .from('recipe_log')
      .select('recipe_id, made_count, last_made_at, rating')
      .eq('user_id', userId)
      .then(({ data, error: err }) => {
        if (!live) return
        if (err) return setError(err.message)
        setLog(new Map((data ?? []).map((r) => [r.recipe_id, r as LogEntry])))
      })
    return () => {
      live = false
    }
  }, [userId])

  const put = (entry: LogEntry) => setLog((m) => new Map(m).set(entry.recipe_id, entry))

  const markMade = useCallback(
    async (recipeId: string) => {
      if (!userId) return
      setError(null)
      const prev = log.get(recipeId)
      const now = new Date().toISOString()
      const next: LogEntry = { recipe_id: recipeId, made_count: (prev?.made_count ?? 0) + 1, last_made_at: now, rating: prev?.rating ?? null }
      put(next)
      const { error: err } = prev
        ? await supabase.from('recipe_log').update({ made_count: next.made_count, last_made_at: now }).eq('user_id', userId).eq('recipe_id', recipeId)
        : await supabase.from('recipe_log').insert({ user_id: userId, recipe_id: recipeId, made_count: 1, last_made_at: now })
      if (err) {
        setError(err.message)
        setLog((m) => {
          const copy = new Map(m)
          if (prev) copy.set(recipeId, prev)
          else copy.delete(recipeId)
          return copy
        })
      }
    },
    [userId, log]
  )

  const rate = useCallback(
    async (recipeId: string, rating: number) => {
      const prev = log.get(recipeId)
      if (!userId || !prev || rating < 1 || rating > 5) return
      setError(null)
      put({ ...prev, rating })
      const { error: err } = await supabase.from('recipe_log').update({ rating }).eq('user_id', userId).eq('recipe_id', recipeId)
      if (err) {
        setError(err.message)
        put(prev)
      }
    },
    [userId, log]
  )

  return { log, error, markMade, rate }
}
