// Edge Function: identify bottles in a photo with Claude vision.
//
// POST { image: <base64, no data: prefix>, media_type: "image/jpeg", known_types?: string[] }
//  -> 200 { bottles: [{ brand, name, generic_type, category, abv, confidence, notes }] }
//
// Deployed with JWT verification ON (the default), so only signed-in users can spend API credit.
// Requires the ANTHROPIC_API_KEY secret:  supabase secrets set ANTHROPIC_API_KEY=...
import Anthropic from 'npm:@anthropic-ai/sdk'
import { withRateLimit } from '../_shared/rateLimit.ts'

const MODEL = 'claude-haiku-5-5'
const MAX_IMAGE_B64_CHARS = 7_000_000 // ~5 MB of image; the client resizes well below this
const MEDIA_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
const TYPE_SLUG = /^[a-z0-9_]{1,40}$/

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })

const BOTTLE_SCHEMA = {
  type: 'object',
  properties: {
    bottles: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          brand: { type: 'string', description: 'Brand exactly as printed on the label. Empty string if not legible.' },
          name: { type: 'string', description: 'Product name/expression as printed (e.g. "Triple Cask Matured"). Empty string if not legible.' },
          generic_type: { type: 'string', description: 'Lowercase snake_case ingredient type, e.g. triple_sec, bourbon, sweet_vermouth.' },
          category: { type: 'string', enum: ['spirit', 'liqueur', 'bitter', 'syrup', 'wine', 'other'] },
          abv: { anyOf: [{ type: 'number' }, { type: 'null' }], description: 'ABV percent if printed on the label, else null.' },
          confidence: { type: 'number', description: '0 to 1: how sure you are of brand AND name, from the label text only.' },
          notes: { type: 'string', description: 'Anything unclear (partly hidden label, glare). Empty string if nothing.' },
        },
        required: ['brand', 'name', 'generic_type', 'category', 'abv', 'confidence', 'notes'],
        additionalProperties: false,
      },
    },
  },
  required: ['bottles'],
  additionalProperties: false,
}

const SYSTEM = `You identify bar bottles from a photo for a home-bar inventory app.

Rules:
- Identify each visible bottle by reading its label. Report one entry per distinct bottle.
- NEVER guess a brand. If the brand or name is not legible, return an empty string for it and give a low confidence; explain in notes.
- Only track bar ingredients: spirits, liqueurs/aperitifs/fortified wine, bitters, syrups/cordials, non-alcoholic spirits, wine. Skip sodas, juices, mixers, water, glassware and anything that is not a bottle.
- generic_type is the ingredient a recipe would call for, lowercase snake_case (Cointreau -> triple_sec; Angostura Aromatic Bitters -> angostura_aromatic). A flavored spirit is its own type (flavored_tequila), not the base spirit.
- confidence reflects how certain you are of the brand and name from the label text, not of the generic type. Use below 0.8 when any label text is partly hidden, blurry or inferred.
- abv only if printed on the label; otherwise null.
- If no bottles are visible, return an empty list.`

Deno.serve(withRateLimit('scan-bottles', async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)

  const apiKey = Deno.env.get('ANTHROPIC_API_KEY')
  if (!apiKey) return json({ error: 'Scan is not configured (missing ANTHROPIC_API_KEY secret).' }, 500)

  let body: { image?: unknown; media_type?: unknown; known_types?: unknown }
  try {
    body = await req.json()
  } catch {
    return json({ error: 'Request body must be JSON.' }, 400)
  }

  const image = typeof body.image === 'string' ? body.image : ''
  const mediaType = typeof body.media_type === 'string' ? body.media_type : ''
  if (!image || !MEDIA_TYPES.has(mediaType)) return json({ error: 'Provide a base64 image and a supported media_type.' }, 400)
  if (image.length > MAX_IMAGE_B64_CHARS) return json({ error: 'Image is too large. Try a smaller photo.' }, 413)

  // Existing generic types help Claude reuse the app's vocabulary. Strictly validated: they go into a prompt.
  const knownTypes = (Array.isArray(body.known_types) ? body.known_types : [])
    .filter((t): t is string => typeof t === 'string' && TYPE_SLUG.test(t))
    .slice(0, 200)

  const client = new Anthropic({ apiKey })

  try {
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 4096,
      system: SYSTEM,
      output_config: { effort: 'low', format: { type: 'json_schema', schema: BOTTLE_SCHEMA } },
      messages: [
        {
          role: 'user',
          content: [
            { type: 'image', source: { type: 'base64', media_type: mediaType, data: image } },
            {
              type: 'text',
              text:
                'List the bottles in this photo.' +
                (knownTypes.length
                  ? ` Prefer these existing generic_type values when one fits: ${knownTypes.join(', ')}.`
                  : ''),
            },
          ],
        },
      ],
    })

    if (response.stop_reason === 'refusal') return json({ error: 'The photo could not be analyzed.' }, 422)
    if (response.stop_reason === 'max_tokens') return json({ error: 'Too many bottles to read at once. Try fewer per photo.' }, 422)

    const text = response.content.find((b: { type: string }) => b.type === 'text') as { text: string } | undefined
    if (!text) return json({ error: 'No result from the model.' }, 502)

    const parsed = JSON.parse(text.text)
    return json({ bottles: Array.isArray(parsed.bottles) ? parsed.bottles : [] })
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) return json({ error: 'Scan is busy. Try again in a minute.' }, 429)
    if (err instanceof Anthropic.AuthenticationError) return json({ error: 'Scan is misconfigured (invalid API key).' }, 500)
    if (err instanceof Anthropic.APIError) {
      console.error('Anthropic API error', err.status, err.message)
      return json({ error: 'The vision service failed. Try again.' }, 502)
    }
    console.error('scan-bottles failed', err)
    return json({ error: 'Unexpected error while scanning.' }, 500)
  }
}))
