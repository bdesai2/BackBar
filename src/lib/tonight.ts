import type { RecipeWithIngredients } from './matching'
import { violatesPrefs, type DietPrefs } from './ingredients'
import { drinkStats, type StrengthLabel } from './nutrition'
import { flavorLabel } from './recipeTags'
import { ingredientLabel } from './units'
import type { LogEntry } from './recipeLog'
import { hasTaste, tasteIngredients, tasteScore, type TasteProfile } from './taste'

/** "What should I make tonight?": the drinks you can make now, best fit first. */

export type Mood = 'any' | StrengthLabel

export interface Pick {
  recipe: RecipeWithIngredients
  score: number
  /** Short plain-language reasons shown under the pick. */
  reasons: string[]
}

export interface TonightOptions {
  canMakeIds: Set<string>
  log: Map<string, LogEntry>
  profile: TasteProfile
  mood?: Mood
  diet?: DietPrefs
  now?: Date
}

const DAY_MS = 86_400_000
/** Made this recently: leave it for another night. */
const RECENT_DAYS = 3
const NEW_BONUS = 0.4
const RECENT_PENALTY = 2

/** A small steady wobble from the recipe and the date, so ties and near-ties change from day to day but not on every render. */
function wobble(id: string, day: string): number {
  let h = 0
  for (const c of id + day) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return (h % 1000) / 1000
}

export function rankTonight(recipes: RecipeWithIngredients[], opts: TonightOptions): Pick[] {
  const { canMakeIds, log, profile, mood = 'any', diet, now = new Date() } = opts
  const day = now.toISOString().slice(0, 10)
  const picks: Pick[] = []

  for (const recipe of recipes) {
    if (!canMakeIds.has(recipe.id)) continue
    if (diet && violatesPrefs(recipe.ingredients, diet)) continue
    const entry = log.get(recipe.id)
    // A drink you rated 1 or 2 stars is not what you want tonight.
    if (entry?.rating && entry.rating <= 2) continue
    if (mood !== 'any' && drinkStats(recipe.ingredients)?.strength !== mood) continue

    const reasons: string[] = []
    let score = tasteScore(recipe, profile)

    if (hasTaste(profile)) {
      const flavors = (recipe.flavors ?? []).filter((f) => (profile.flavors.get(f) ?? 0) > 0 && profile.topFlavors.includes(f))
      if (flavors.length > 0) reasons.push(`${flavors.slice(0, 2).map(flavorLabel).join(' and ')}, which you like`)
      const liked = tasteIngredients(recipe).find((t) => profile.topIngredients.includes(t))
      if (liked) reasons.push(`Made with ${ingredientLabel(liked)}, a favorite of yours`)
    }
    if (entry?.is_favorite) reasons.push('One of your favorites')
    else if (entry?.want_to_try) reasons.push('On your want-to-try list')
    if ((entry?.made_count ?? 0) === 0) {
      score += NEW_BONUS
      if (!entry?.want_to_try) reasons.push("You haven't made it yet")
    } else if (entry?.last_made_at && (now.getTime() - new Date(entry.last_made_at).getTime()) / DAY_MS < RECENT_DAYS) {
      score -= RECENT_PENALTY
    }
    if (entry?.is_favorite) score += 0.5
    if (entry?.want_to_try) score += 0.3

    if (reasons.length === 0) reasons.push('You have everything for it')
    picks.push({ recipe, score: score + wobble(recipe.id, day) * 0.3, reasons: reasons.slice(0, 3) })
  }

  return picks.sort((a, b) => b.score - a.score || a.recipe.name.localeCompare(b.recipe.name))
}
