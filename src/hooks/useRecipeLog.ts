import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { LogEntry } from '../lib/recipeLog'

type Flag = 'is_favorite' | 'want_to_try'

/** The signed-in user's history with recipes (made, rating, favorite, want to try), keyed by recipe id. */
export function useRecipeLog(userId: string | null) {
  const [log, setLog] = useState<Map<string, LogEntry>>(new Map())
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!userId) return
    let live = true
    supabase
      .from('recipe_log')
      .select('recipe_id, made_count, last_made_at, rating, is_favorite, want_to_try')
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
  const restore = (recipeId: string, prev: LogEntry | undefined) =>
    setLog((m) => {
      const copy = new Map(m)
      if (prev) copy.set(recipeId, prev)
      else copy.delete(recipeId)
      return copy
    })

  /** Save a change for one recipe: update the row if there is one, otherwise create it. Undoes the screen change on failure. */
  const save = useCallback(
    async (recipeId: string, change: Partial<LogEntry>) => {
      if (!userId) return
      setError(null)
      const prev = log.get(recipeId)
      const next: LogEntry = prev
        ? { ...prev, ...change }
        : { recipe_id: recipeId, made_count: 0, last_made_at: null, rating: null, is_favorite: false, want_to_try: false, ...change }
      put(next)
      const { recipe_id: _ignored, ...fields } = next
      const { error: err } = prev
        ? await supabase.from('recipe_log').update(change).eq('user_id', userId).eq('recipe_id', recipeId)
        : await supabase.from('recipe_log').insert({ user_id: userId, recipe_id: recipeId, ...fields })
      if (err) {
        setError(err.message)
        restore(recipeId, prev)
      }
    },
    [userId, log]
  )

  const markMade = useCallback(
    (recipeId: string) =>
      save(recipeId, { made_count: (log.get(recipeId)?.made_count ?? 0) + 1, last_made_at: new Date().toISOString() }),
    [log, save]
  )

  const rate = useCallback(
    async (recipeId: string, rating: number) => {
      const prev = log.get(recipeId)
      if (!prev || prev.made_count < 1 || rating < 1 || rating > 5) return
      await save(recipeId, { rating })
    },
    [log, save]
  )

  const toggle = useCallback((recipeId: string, flag: Flag) => save(recipeId, { [flag]: !log.get(recipeId)?.[flag] }), [log, save])
  const toggleFavorite = useCallback((recipeId: string) => toggle(recipeId, 'is_favorite'), [toggle])
  const toggleWantToTry = useCallback((recipeId: string) => toggle(recipeId, 'want_to_try'), [toggle])

  return { log, error, markMade, rate, toggleFavorite, toggleWantToTry }
}
