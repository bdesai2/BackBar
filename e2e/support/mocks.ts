import type { Page } from '@playwright/test'

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type',
  'access-control-allow-methods': 'POST, OPTIONS',
}

/**
 * Stand in for one Edge Function so tests never call the real model (cost, randomness).
 * Returns the request bodies it received, so tests can check what the app sent.
 */
export async function mockFunction(page: Page, name: string, reply: unknown | ((body: any) => { status?: number; json: unknown })) {
  const calls: any[] = []
  await page.route(`**/functions/v1/${name}`, async (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS })
    const body = route.request().postDataJSON()
    calls.push(body)
    const out = typeof reply === 'function' ? (reply as (b: any) => { status?: number; json: unknown })(body) : { json: reply }
    await route.fulfill({
      status: out.status ?? 200,
      headers: { ...CORS, 'content-type': 'application/json' },
      body: JSON.stringify(out.json),
    })
  })
  return calls
}

const ing = (generic_type: string, amount: number, unit = 'oz', optional = false) => ({ generic_type, amount, unit, optional })
const drink = (name: string, ingredients: unknown[], flavors = ['citrus']) => ({
  name, glass: 'coupe', garnish: 'Lemon twist', steps: ['Shake with ice.', 'Strain.'], note: 'Bright and balanced.',
  flavors, color: 'amber', ingredients,
})

/** Test user A owns gin and campari. Names carry a marker so cleanup and assertions are unambiguous. */
export const CREATE_REPLY = {
  drink: drink('E2E Copper Hour', [ing('gin', 2), ing('campari', 0.75), ing('lemon_juice', 0.75)]),
  upgrade: {
    bottle_type: 'sweet_vermouth',
    reason: 'Adds depth and a little sweetness.',
    drink: drink('E2E Ember Hour', [ing('gin', 1.5), ing('campari', 1), ing('sweet_vermouth', 1)]),
  },
  dream: drink('E2E Smoke Signal', [ing('mezcal', 2), ing('campari', 0.5), ing('lime_juice', 0.75)], ['smoky']),
}

export const MOCKTAIL_REPLY = {
  drink: drink('E2E Honey Mint Cooler', [ing('lemon_juice', 1), ing('honey', 0.5), ing('mint', 1, 'ea')], ['refreshing']),
  upgrade: null,
  dream: null,
}

export const IMPORT_REPLY = {
  drink: drink('E2E Garden Gimlet', [ing('gin', 2), ing('cucumber_syrup', 0.75)], ['herbal']),
}
