// Wraps an Edge Function handler with a per-user daily cap.
//
// - Identifies the caller from their JWT (the gateway already checks it is valid).
// - Reserves a slot through reserve_ai_call() (atomic, so parallel requests cannot slip past the cap).
// - Gives the slot back when the handler fails or refuses (status 400 or higher), so only successful calls count.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { LIMITS, limitMessage, type LimitedFunction } from './limits.ts'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })

export function withRateLimit(fn: LimitedFunction, handler: (req: Request) => Promise<Response> | Response) {
  return async (req: Request): Promise<Response> => {
    if (req.method !== 'POST') return handler(req) // CORS preflight and wrong methods cost nothing

    const url = Deno.env.get('SUPABASE_URL')
    const anon = Deno.env.get('SUPABASE_ANON_KEY')
    const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    if (!url || !anon || !service) return json({ error: 'This feature is not configured.' }, 500)

    const authed = createClient(url, anon, { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } })
    const { data: userData, error: userError } = await authed.auth.getUser()
    const user = userData?.user
    if (userError || !user) return json({ error: 'Sign in again.' }, 401)

    const db = createClient(url, service)
    const { data: slot, error } = await db.rpc('reserve_ai_call', { p_user: user.id, p_fn: fn, p_limit: LIMITS[fn] })
    if (error) {
      console.error('reserve_ai_call failed', error.message)
      return json({ error: 'Could not check your daily limit. Try again.' }, 500)
    }
    if (!slot) return json({ error: limitMessage(fn) }, 429)

    const release = async () => {
      await db.from('ai_usage_log').delete().eq('id', slot)
    }
    let res: Response
    try {
      res = await handler(req)
    } catch (e) {
      await release()
      throw e
    }
    if (res.status >= 400) await release()
    return res
  }
}
