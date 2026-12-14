import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { e2eEnv } from './env'

export type Creds = { email: string; password: string }

/** A supabase-js client signed in as the given test user (subject to RLS, like the real app). Creates the user if needed. */
export async function signedInClient(creds: Creds): Promise<{ client: SupabaseClient; userId: string }> {
  const { url, anonKey } = e2eEnv()
  const client = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } })
  let { data, error } = await client.auth.signInWithPassword(creds)
  if (error) {
    const up = await client.auth.signUp(creds)
    if (up.error) throw new Error(`Cannot sign in or sign up ${creds.email}: ${error.message} / ${up.error.message}`)
    ;({ data, error } = await client.auth.signInWithPassword(creds))
    if (error || !data.user) {
      throw new Error(`Created ${creds.email} but cannot sign in. Turn off "Confirm email" in the test project (Auth settings) or confirm the user by hand.`)
    }
  }
  return { client, userId: data.user!.id }
}

const CATEGORY: Record<string, string> = { campari: 'liqueur', sweet_vermouth: 'wine', dry_vermouth: 'wine' }

/** Replace the user's inventory with one product of each given generic type, creating a test product when the catalog has none. */
export async function setInventory(client: SupabaseClient, userId: string, types: string[]) {
  const del = await client.from('inventory').delete().eq('user_id', userId)
  if (del.error) throw del.error
  const { data: found, error } = await client.from('products').select('id, generic_type').in('generic_type', types)
  if (error) throw error
  const ids = new Map<string, string>()
  for (const p of found ?? []) if (!ids.has(p.generic_type)) ids.set(p.generic_type, p.id)

  for (const t of types.filter((t) => !ids.has(t))) {
    const made = await client
      .from('products')
      .insert({ brand: 'E2E', name: t, generic_type: t, category: CATEGORY[t] ?? 'spirit', abv: 40 })
      .select('id')
      .single()
    if (made.error) throw made.error
    ids.set(t, made.data.id)
  }

  const ins = await client.from('inventory').insert(types.map((t) => ({ user_id: userId, product_id: ids.get(t)! })))
  if (ins.error) throw ins.error
}

/** Delete the user's own custom recipes (ingredients go with them). */
export async function clearCustomRecipes(client: SupabaseClient, userId: string) {
  const { error } = await client.from('recipes').delete().eq('user_id', userId)
  if (error) throw error
}
