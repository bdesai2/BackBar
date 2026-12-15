import type { RecipeWithIngredients } from './matching'
import { MIXER_TYPES, isTrackedType } from './ingredients'
import { drinkStats, type StrengthLabel } from './nutrition'
import { isMade, type LogEntry } from './recipeLog'

/**
 * A user's taste, worked out from what they have favorited, wanted to try, made and rated.
 * Everything here runs in the browser: no AI call, no cost, nothing stored.
 */

const RATING_WEIGHT: Record<number, number> = { 1: -3, 2: -1.5, 3: 0, 4: 2, 5: 3 }
const FAVORITE_WEIGHT = 3
const WANT_WEIGHT = 1
const MADE_WEIGHT = 0.5

/** How much one drink says about the user's taste: positive = liked, negative = disliked, 0 = nothing to learn. */
export function signalWeight(entry: LogEntry | undefined): number {
  if (!entry) return 0
  let w = 0
  if (entry.is_favorite) w += FAVORITE_WEIGHT
  if (entry.want_to_try) w += WANT_WEIGHT
  if (entry.rating) w += RATING_WEIGHT[entry.rating] ?? 0
  else if (isMade(entry)) w += MADE_WEIGHT
  return w
}

export interface TasteProfile {
  flavors: Map<string, number>
  ingredients: Map<string, number>
  strengths: Map<StrengthLabel, number>
  /** How many drinks taught us something. */
  signals: number
  topFlavors: string[]
  topIngredients: string[]
  /** The strength the user's liked drinks lean to, or null when unclear. */
  favoriteStrength: StrengthLabel | null
}

/** Below this many informative drinks there is not enough to call it a taste. */
export const MIN_SIGNALS = 3

/** Ingredients that say something about taste: spirits, liqueurs, bitters and the like, not juices or sodas. */
export const tasteIngredients = (r: RecipeWithIngredients): string[] =>
  [...new Set(r.ingredients.filter((i) => !i.optional && isTrackedType(i.generic_type) && !MIXER_TYPES.has(i.generic_type)).map((i) => i.generic_type))]

function add<K>(m: Map<K, number>, key: K, w: number) {
  m.set(key, (m.get(key) ?? 0) + w)
}

const top = <K,>(m: Map<K, number>, n: number): K[] =>
  [...m.entries()].filter(([, w]) => w > 0).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k]) => k)

export function buildTasteProfile(recipes: RecipeWithIngredients[], log: Map<string, LogEntry>): TasteProfile {
  const flavors = new Map<string, number>()
  const ingredients = new Map<string, number>()
  const strengths = new Map<StrengthLabel, number>()
  let signals = 0

  for (const r of recipes) {
    const w = signalWeight(log.get(r.id))
    if (w === 0) continue
    signals++
    for (const f of r.flavors ?? []) add(flavors, f, w)
    for (const t of tasteIngredients(r)) add(ingredients, t, w)
    const s = drinkStats(r.ingredients)?.strength
    if (s) add(strengths, s, w)
  }

  return {
    flavors,
    ingredients,
    strengths,
    signals,
    topFlavors: top(flavors, 4),
    topIngredients: top(ingredients, 4),
    favoriteStrength: top(strengths, 1)[0] ?? null,
  }
}

export const hasTaste = (p: TasteProfile): boolean => p.signals >= MIN_SIGNALS

const mean = (xs: number[]) => (xs.length === 0 ? 0 : xs.reduce((a, b) => a + b, 0) / xs.length)

/** How well a recipe fits the profile. Above 0 fits, below 0 clashes. Not comparable between users. */
export function tasteScore(recipe: RecipeWithIngredients, p: TasteProfile): number {
  if (!hasTaste(p)) return 0
  const f = mean((recipe.flavors ?? []).map((x) => p.flavors.get(x) ?? 0))
  const i = mean(tasteIngredients(recipe).map((x) => p.ingredients.get(x) ?? 0))
  const s = drinkStats(recipe.ingredients)?.strength
  return (f + i + (s ? (p.strengths.get(s) ?? 0) * 0.5 : 0)) / p.signals
}
