import { FLAVORS, COLORS } from './recipeTags'
import { GENERIC_PRODUCTS } from './referenceProducts'
import { isAlcoholic } from './nutrition'
import { UNTRACKED_TYPES, isTrackedType, ownedTypeSet, violatesPrefs, type DietPrefs } from './ingredients'

export const UNITS = ['oz', 'dash', 'drop', 'tsp', 'tbsp', 'barspoon', 'ea', 'top'] as const
export const GLASSES = ['coupe', 'rocks', 'highball', 'collins', 'martini', 'flute', 'wine', 'mug', 'tiki', 'hurricane', 'shot'] as const
const COLOR_IDS = COLORS.map((c) => c.id)
const SLUG = /^[a-z0-9_]{1,40}$/

export interface DrinkIngredient {
  generic_type: string
  amount: number
  unit: (typeof UNITS)[number]
  optional: boolean
}

export interface GeneratedDrink {
  name: string
  glass: string
  garnish: string | null
  steps: string[]
  note: string
  flavors: string[]
  color: string
  ingredients: DrinkIngredient[]
}

export interface Upgrade {
  bottle_type: string
  reason: string
  drink: GeneratedDrink
}

export interface DrinkResult {
  drink: GeneratedDrink
  upgrade: Upgrade | null
  /** The best drink for the request, whatever bottles the user has. Not checked against the inventory. */
  dream: GeneratedDrink | null
}

/** 'none' means alcohol-free: a mocktail. */
export type StrengthChoice = 'none' | 'light' | 'medium' | 'strong'

export interface Mood {
  flavors: string[]
  strength: StrengthChoice | null
  base: string | null
  /** The user's own words: an occasion, interests, tastes. */
  notes?: string
}

const str = (v: unknown, max: number): string => (typeof v === 'string' ? v.trim().slice(0, max) : '')

export interface SanitizeLimits {
  maxAmount: number
  maxIngredients: number
}

const GENERATED_LIMITS: SanitizeLimits = { maxAmount: 12, maxIngredients: 9 }
/** Imported recipes can be punches and batches, so they get roomier limits. */
export const IMPORTED_LIMITS: SanitizeLimits = { maxAmount: 64, maxIngredients: 14 }

/** Shape-check a drink from the model. Returns null if it is unusable. Does not check the user's inventory. */
export function sanitizeDrink(raw: unknown, limits: SanitizeLimits = GENERATED_LIMITS): GeneratedDrink | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  const name = str(r.name, 60)
  if (!name) return null

  const ingredients: DrinkIngredient[] = []
  for (const i of Array.isArray(r.ingredients) ? r.ingredients : []) {
    const ing = i as Record<string, unknown>
    const type = typeof ing?.generic_type === 'string' ? ing.generic_type : ''
    const amount = typeof ing?.amount === 'number' ? ing.amount : NaN
    if (!SLUG.test(type) || !Number.isFinite(amount) || amount <= 0 || amount > limits.maxAmount) return null
    if (!(UNITS as readonly string[]).includes(String(ing.unit))) return null
    ingredients.push({ generic_type: type, amount, unit: ing.unit as DrinkIngredient['unit'], optional: ing.optional === true })
  }
  if (ingredients.length < 2 || ingredients.length > limits.maxIngredients) return null

  const steps = (Array.isArray(r.steps) ? r.steps : []).map((s) => str(s, 240)).filter(Boolean).slice(0, 8)
  if (steps.length === 0) return null

  const glass = (GLASSES as readonly string[]).includes(String(r.glass)) ? String(r.glass) : 'coupe'
  const color = COLOR_IDS.includes(String(r.color)) ? String(r.color) : 'amber'
  const flavors = (Array.isArray(r.flavors) ? r.flavors : []).filter((f): f is string => (FLAVORS as readonly string[]).includes(f as string)).slice(0, 4)
  const garnish = str(r.garnish, 100) || null

  return { name, glass, garnish, steps, note: str(r.note, 400), flavors, color, ingredients }
}

/** Required ingredient types the user lacks (ignores pantry staples and optional ingredients). */
export function missingTypes(drink: GeneratedDrink, ownedBottleTypes: Iterable<string>): string[] {
  const owned = ownedTypeSet(ownedBottleTypes)
  const out: string[] = []
  for (const ing of drink.ingredients) {
    if (ing.optional || !isTrackedType(ing.generic_type) || owned.has(ing.generic_type)) continue
    if (!out.includes(ing.generic_type)) out.push(ing.generic_type)
  }
  return out
}

/** The drink must be makeable now and respect diet preferences. Never trusts the model's claims. */
export function isMakeableNow(drink: GeneratedDrink, ownedBottleTypes: Iterable<string>, diet: DietPrefs): boolean {
  return missingTypes(drink, ownedBottleTypes).length === 0 && !violatesPrefs(drink.ingredients, diet)
}

/** The stretch drink must lack exactly the one bottle it names, and respect diet preferences. */
export function isValidUpgrade(up: Upgrade, ownedBottleTypes: Iterable<string>, diet: DietPrefs): boolean {
  const missing = missingTypes(up.drink, ownedBottleTypes)
  return missing.length === 1 && missing[0] === up.bottle_type && !violatesPrefs(up.drink.ingredients, diet)
}

/** True if any ingredient (even an optional one) contains alcohol. */
export const hasAlcohol = (drink: GeneratedDrink): boolean => drink.ingredients.some((i) => isAlcoholic(i.generic_type))

/**
 * Check a model response against the user's inventory. Drops an invalid stretch or dream drink; throws if the main drink is invalid.
 * With alcoholFree, any drink containing alcohol counts as invalid.
 */
export function checkResult(raw: unknown, ownedBottleTypes: string[], diet: DietPrefs, alcoholFree = false): DrinkResult {
  const r = (raw ?? {}) as Record<string, unknown>
  const drink = sanitizeDrink(r.drink)
  if (drink && alcoholFree && hasAlcohol(drink)) throw new Error('That one had alcohol in it. Try again.')
  if (!drink || !isMakeableNow(drink, ownedBottleTypes, diet)) {
    throw new Error('That one used something you do not have. Try again.')
  }
  let upgrade: Upgrade | null = null
  const u = r.upgrade as Record<string, unknown> | null | undefined
  if (u && typeof u === 'object') {
    const upDrink = sanitizeDrink(u.drink)
    const candidate = upDrink ? { bottle_type: String(u.bottle_type ?? ''), reason: str(u.reason, 200), drink: upDrink } : null
    if (candidate && SLUG.test(candidate.bottle_type) && isValidUpgrade(candidate, ownedBottleTypes, diet) && !(alcoholFree && hasAlcohol(candidate.drink))) upgrade = candidate
  }
  const dreamDrink = sanitizeDrink(r.dream)
  const dream = dreamDrink && !violatesPrefs(dreamDrink.ingredients, diet) && !(alcoholFree && hasAlcohol(dreamDrink)) ? dreamDrink : null
  return { drink, upgrade, dream }
}

/** Pantry items the app assumes you have, offered to the model as free to use. */
export function stapleTypes(diet: DietPrefs): string[] {
  const skip = new Set(['ice', 'water', 'hot_water', 'peach_puree', 'fruit_puree', 'donns_mix', 'honey_mix', 'chamomile_cordial'])
  return [...UNTRACKED_TYPES].filter((t) => !skip.has(t) && !violatesPrefs([{ generic_type: t, optional: false }], diet))
}

/** Stable per-user fingerprint of a drink, so saving the same drink twice is caught. Not shared across users. */
export async function specHash(userId: string, drink: GeneratedDrink): Promise<string> {
  const canon = JSON.stringify([
    userId,
    drink.name.toLowerCase(),
    [...drink.ingredients].map((i) => [i.generic_type, i.amount, i.unit, i.optional]).sort(),
  ])
  const bytes = new TextEncoder().encode(canon)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

/** Where an imported recipe came from: a host name (link) or 'My own' (typed description). */
export interface ImportMeta {
  source: string
  url?: string
}

/** Database rows for saving a drink as a private custom recipe. */
export function recipeRow(userId: string, drink: GeneratedDrink, hash: string, mood: Mood, imported?: ImportMeta) {
  const specs = imported
    ? { serves: '1', method: drink.steps.join(' '), imported: true, ...(imported.url ? { source_url: imported.url.slice(0, 500) } : {}) }
    : { serves: '1', method: drink.steps.join(' '), generated: true, mood: { flavors: mood.flavors, strength: mood.strength, base: mood.base, notes: mood.notes ?? '' } }
  return {
    user_id: userId,
    name: drink.name,
    kind: 'custom' as const,
    spec_hash: hash,
    specs,
    glass: drink.glass,
    garnish: drink.garnish,
    steps: drink.steps,
    note: drink.note || null,
    tested: false,
    source: imported ? imported.source.slice(0, 80) : 'AI',
    flavors: drink.flavors,
    color: drink.color,
  }
}

export function ingredientRows(recipeId: string, drink: GeneratedDrink) {
  return drink.ingredients.map((i) => ({
    recipe_id: recipeId,
    generic_type: i.generic_type,
    amount: i.amount,
    unit: i.unit,
    optional: i.optional,
  }))
}

/** Every ingredient type the app knows: the product catalog plus whatever the recipes use. Staples included. */
export function allKnownTypes(recipes: { ingredients: { generic_type: string }[] }[]): string[] {
  const t = new Set<string>(GENERIC_PRODUCTS.map(([type]) => type))
  for (const r of recipes) for (const i of r.ingredients) t.add(i.generic_type)
  return [...t]
}
