// Edge Function: make a photo for one of the caller's own custom (AI-made or imported) recipes.
//
// POST { recipe_id: uuid } -> 200 { image_path: "private:<user id>/<recipe id>.jpg" }
//
// - Verifies the caller's JWT, and that the recipe is theirs, kind 'custom', and has no photo yet.
// - Limits each user to DAILY_LIMIT photos per rolling 24 hours (a failed generation does not count).
// - Builds the prompt from the recipe's own fields only, then asks OpenAI for one image.
// - Stores it in the private "recipe-photos" bucket and points the recipe's image_path at it.
// Requires the OPENAI_API_KEY secret. Optional: OPENAI_IMAGE_MODEL (default gpt-image-2.5-flare; gpt-image-1 was retired in Oct 2026), OPENAI_IMAGE_QUALITY (default medium).
import { createClient } from 'npm:@supabase/supabase-js@2'
import { DAILY_LIMIT, PRIVATE_PREFIX, photoPath, photoPrompt } from './prompt.ts'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)

  const openaiKey = Deno.env.get('OPENAI_API_KEY')
  const url = Deno.env.get('SUPABASE_URL')
  const anon = Deno.env.get('SUPABASE_ANON_KEY')
  const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!openaiKey || !url || !anon || !service) return json({ error: 'Photo creation is not configured.' }, 500)

  let recipeId: unknown
  try {
    recipeId = (await req.json()).recipe_id
  } catch {
    return json({ error: 'Request body must be JSON.' }, 400)
  }
  if (typeof recipeId !== 'string' || !UUID.test(recipeId)) return json({ error: 'recipe_id must be a UUID.' }, 400)

  const authed = createClient(url, anon, { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } })
  const { data: userData, error: userError } = await authed.auth.getUser()
  const user = userData?.user
  if (userError || !user) return json({ error: 'Sign in again.' }, 401)

  const db = createClient(url, service)
  const { data: recipe } = await db
    .from('recipes')
    .select('id, name, glass, garnish, color, kind, user_id, image_path')
    .eq('id', recipeId)
    .maybeSingle()
  if (!recipe || recipe.user_id !== user.id || recipe.kind !== 'custom') return json({ error: 'Recipe not found.' }, 404)
  if (recipe.image_path) return json({ image_path: recipe.image_path })

  // Reserve a slot first so parallel requests cannot all slip under the limit.
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
  const { data: slot, error: slotError } = await db.from('recipe_photo_log').insert({ user_id: user.id, recipe_id: recipe.id }).select('id').single()
  if (slotError || !slot) return json({ error: 'Could not start the photo.' }, 500)
  const release = () => db.from('recipe_photo_log').delete().eq('id', slot.id)
  const { count } = await db.from('recipe_photo_log').select('id', { count: 'exact', head: true }).eq('user_id', user.id).gte('created_at', since)
  if ((count ?? 0) > DAILY_LIMIT) {
    await release()
    return json({ error: `You have used all ${DAILY_LIMIT} photos for today. Try again tomorrow.` }, 429)
  }

  try {
    const res = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: { Authorization: `Bearer ${openaiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: Deno.env.get('OPENAI_IMAGE_MODEL') ?? 'gpt-image-2.5-flare',
        prompt: photoPrompt(recipe),
        size: '1536x1024',
        quality: Deno.env.get('OPENAI_IMAGE_QUALITY') ?? 'medium',
        output_format: 'jpeg',
        output_compression: 80,
        n: 1,
      }),
      signal: AbortSignal.timeout(100_000),
    })
    if (!res.ok) {
      await release()
      const raw = await res.text().catch(() => '')
      console.error('openai image error', res.status, raw.slice(0, 300))
      // OpenAI's error code and message contain no secrets; passing them on makes setup problems diagnosable.
      let code = ''
      try {
        const e = JSON.parse(raw)?.error
        code = [e?.code, e?.message].filter((x) => typeof x === 'string').join(': ').slice(0, 200)
      } catch { /* not JSON */ }
      const friendly = res.status === 400 ? 'That drink could not be pictured.' : 'The photo service is busy. Try again soon.'
      return json({ error: `${friendly} (OpenAI ${res.status}${code ? ` - ${code}` : ''})` }, 502)
    }
    const b64 = (await res.json())?.data?.[0]?.b64_json
    if (typeof b64 !== 'string') {
      await release()
      return json({ error: 'No photo came back.' }, 502)
    }
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))

    const path = photoPath(user.id, recipe.id)
    const { error: uploadError } = await db.storage.from('recipe-photos').upload(path, bytes, { contentType: 'image/jpeg', upsert: true })
    if (uploadError) {
      await release()
      return json({ error: 'Could not store the photo.' }, 500)
    }
    const imagePath = PRIVATE_PREFIX + path
    await db.from('recipes').update({ image_path: imagePath }).eq('id', recipe.id).eq('user_id', user.id).is('image_path', null)
    return json({ image_path: imagePath })
  } catch (e) {
    await release()
    console.error('generate-photo failed', e)
    return json({ error: 'The photo took too long. Try again.' }, 504)
  }
})
