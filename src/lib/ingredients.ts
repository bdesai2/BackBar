/**
 * Recipe ingredients fall into two groups:
 *  - tracked: bar ingredients the user adds to inventory (spirits, liqueurs, bitters, syrups, wine)
 *  - untracked: mixers, juices, citrus, sugar, garnish and pantry items. We never ask the user to
 *    "own" these, so matching ignores them (CLAUDE.md: do not track sodas, juices, citrus, simple syrup).
 *
 * Sodas and juices are tracked like bottles (some recipes need a specific one), so they are NOT listed here.
 *
 * Any generic_type NOT listed here is treated as tracked, so an unknown bottle type still has to be
 * in the user's bar. Add new mixers/pantry slugs here when seeding recipes.
 */
export const UNTRACKED_TYPES: ReadonlySet<string> = new Set([
  // water & ice
  'water', 'hot_water', 'ice',
  // purees (sodas and juices are tracked now, see SODA_TYPES / JUICE_TYPES)
  'peach_puree',
  // fresh citrus: assumed to be in the kitchen, like sugar (other juices are tracked)
  'lemon_juice', 'lime_juice',
  // sugar & sweeteners
  'simple_syrup', 'sugar', 'sugar_cube', 'brown_sugar', 'honey',
  // garnish, spice & pantry
  'mint', 'cinnamon_stick', 'clove', 'star_anise', 'salt', 'pepper', 'celery_salt', 'tabasco',
  'worcestershire_sauce', 'orange_flower_water', 'vanilla_extract', 'hot_chili_pepper', 'onion',
  'fresh_ginger', 'garnish_fruit', 'fruit_puree', 'grapes', 'maple_syrup', 'marmalade',
  // house-made or specialty mixes we cannot ask the user to own
  'donns_mix', 'honey_mix', 'chamomile_cordial', 'elderflower_cordial',
  // egg & dairy (also gated by user preferences, see EGG_TYPES / DAIRY_TYPES)
  'egg_white', 'egg_yolk', 'whole_egg', 'cream', 'milk', 'half_and_half', 'coconut_milk', 'coconut_cream',
])

/** Sodas and mixers the user adds to their inventory like a bottle. */
export const SODA_TYPES: readonly string[] = [
  'club_soda', 'tonic_water', 'ginger_beer', 'ginger_ale', 'cola', 'lemon_lime_soda', 'grapefruit_soda',
]

/** Juices the user adds to their inventory like a bottle. Lemon and lime are assumed on hand, so they are not here. */
export const JUICE_TYPES: readonly string[] = [
  'orange_juice', 'grapefruit_juice', 'cranberry_juice', 'pineapple_juice',
  'tomato_juice', 'apple_juice', 'concord_grape_juice', 'olive_juice', 'sugar_cane_juice',
]

/** Coffee, tea and cider: not always in the house, so tracked like juices. */
export const BREW_TYPES: readonly string[] = ['espresso', 'hot_black_coffee', 'tea', 'hot_apple_cider']

/** Non-alcoholic items the user ticks in the inventory's quick-add list (soda_water is the same as club_soda). */
export const MIXER_TYPES: ReadonlySet<string> = new Set([...SODA_TYPES, ...JUICE_TYPES, ...BREW_TYPES, 'soda_water'])

/** Ingredient types a user who avoids egg should not be offered recipes for. */
export const EGG_TYPES: ReadonlySet<string> = new Set(['egg_white', 'egg_yolk', 'whole_egg'])

/** Ingredient types a user who avoids dairy should not be offered recipes for. Coconut milk is plant-based. */
export const DAIRY_TYPES: ReadonlySet<string> = new Set(['cream', 'milk', 'half_and_half'])

export function isTrackedType(genericType: string): boolean {
  return !UNTRACKED_TYPES.has(genericType)
}

const ALWAYS_ASSUMED: ReadonlySet<string> = new Set(['ice', 'water', 'hot_water'])

/**
 * Required ingredients that matching ignores (juices, mixers, sugar, eggs, herbs...) and the user must
 * have on hand. Ice and water are assumed. Returns unique generic_types in recipe order.
 */
export function extraIngredients(ingredients: { generic_type: string; optional: boolean }[]): string[] {
  const out: string[] = []
  for (const ing of ingredients) {
    if (ing.optional || isTrackedType(ing.generic_type) || ALWAYS_ASSUMED.has(ing.generic_type)) continue
    if (!out.includes(ing.generic_type)) out.push(ing.generic_type)
  }
  return out
}

export interface DietPrefs {
  no_egg: boolean
  no_dairy: boolean
}

/** True if the recipe has a required egg/dairy ingredient the user wants to avoid. Optional ones are skipped. */
export function violatesPrefs(
  ingredients: { generic_type: string; optional: boolean }[],
  prefs: DietPrefs
): boolean {
  return ingredients.some(
    (ing) =>
      !ing.optional &&
      ((prefs.no_egg && EGG_TYPES.has(ing.generic_type)) ||
        (prefs.no_dairy && DAIRY_TYPES.has(ing.generic_type)))
  )
}

/**
 * Recipe types that a different owned bottle type can stand in for.
 * Key = generic_type used by a recipe; value = bottle generic_types that satisfy it.
 * Deliberately narrow: flavored spirits never stand in for the plain spirit, and
 * Japanese whisky is not Scotch.
 */
export const SATISFIED_BY: Readonly<Record<string, readonly string[]>> = {
  scotch_whisky: ['blended_malt_scotch', 'single_malt_scotch', 'blended_scotch', 'single_malt'],
  cognac_or_brandy: ['cognac', 'brandy', 'armagnac'],
  bourbon_or_rye: ['bourbon', 'rye_whiskey'],
  angostura_orange: ['orange_bitters'],
  club_soda: ['soda_water'],
  soda_water: ['club_soda'],
}

/** The set of recipe ingredient types a user's bottle types can cover (their own types plus stand-ins). */
export function ownedTypeSet(bottleTypes: Iterable<string>): Set<string> {
  const owned = new Set(bottleTypes)
  for (const [recipeType, bottles] of Object.entries(SATISFIED_BY)) {
    if (bottles.some((b) => owned.has(b))) owned.add(recipeType)
  }
  return owned
}
