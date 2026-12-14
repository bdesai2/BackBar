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

/** Replace the user's inventory with one product of each given generic type. */
export async function setInventory(client: SupabaseClient, userId: string, types: string[]) {
  const del = await client.from('inventory').delete().eq('user_id', userId)
  if (del.error) throw del.error
  const { data: products, error } = await client.from('products').select('id, generic_type').in('generic_type', types)
  if (error) throw error
  const rows = types.map((t) => {
    const p = products?.find((x) => x.generic_type === t)
    if (!p) throw new Error(`The test project has no product of type "${t}". Apply all migrations (seed_products) first.`)
    return { user_id: userId, product_id: p.id }
  })
  const ins = await client.from('inventory').insert(rows)
  if (ins.error) throw ins.error
}

/** Delete the user's own custom recipes (ingredients go with them). */
export async function clearCustomRecipes(client: SupabaseClient, userId: string) {
  const { error } = await client.from('recipes').delete().eq('user_id', userId)
  if (error) throw error
}
