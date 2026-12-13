import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { UnitSystem } from '../lib/units'

export interface Prefs {
  no_egg: boolean
  no_dairy: boolean
  units: UnitSystem
}

/** Matches the user_prefs column defaults, used until the user saves a row. */
export const DEFAULT_PREFS: Prefs = { no_egg: true, no_dairy: true, units: 'oz' }

export function usePrefs(userId: string | null) {
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!userId) {
      setLoading(false)
      return
    }
    let cancelled = false
    ;(async () => {
      const { data, error: err } = await supabase
        .from('user_prefs')
        .select('no_egg, no_dairy, units')
        .eq('user_id', userId)
        .maybeSingle()
      if (cancelled) return
      if (err) setError(err.message)
      else if (data) setPrefs({ no_egg: data.no_egg, no_dairy: data.no_dairy, units: data.units })
      setLoading(false)
    })()
    return () => {
      cancelled = true
    }
  }, [userId])

  /** Saves a change; the UI updates immediately and rolls back if the save fails. */
  const update = useCallback(
    async (patch: Partial<Prefs>) => {
      if (!userId) return
      const previous = prefs
      const next = { ...prefs, ...patch }
      setPrefs(next)
      setError(null)
      const { error: err } = await supabase
        .from('user_prefs')
        .upsert({ user_id: userId, ...next }, { onConflict: 'user_id' })
      if (err) {
        setPrefs(previous)
        setError(`Couldn't save your preferences: ${err.message}`)
      }
    },
    [userId, prefs]
  )

  return { prefs, loading, error, update }
}
