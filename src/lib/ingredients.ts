/**
 * Recipe ingredients fall into two groups:
 *  - tracked: bar ingredients the user adds to inventory (spirits, liqueurs, bitters, syrups, wine)
 *  - untracked: mixers, juices, citrus, sugar, garnish and pantry items. We never ask the user to
 *    "own" these, so matching ignores them (CLAUDE.md: do not track sodas, juices, citrus, simple syrup).
 *
 * Any generic_type NOT listed here is treated as tracked, so an unknown bottle type still has to be
 * in the user's bar. Add new mixers/pantry slugs here when seeding recipes.
 */
export const UNTRACKED_TYPES: ReadonlySet<string> = new Set([
  // water & ice
  'water', 'hot_water', 'ice',
  // sodas & mixers
  'club_soda', 'soda_water', 'tonic_water', 'ginger_beer', 'ginger_ale', 'cola', 'lemon_lime_soda',
  // juices & citrus
  'lemon_juice', 'lime_juice', 'orange_juice', 'grapefruit_juice', 'cranberry_juice', 'pineapple_juice',
  'tomato_juice', 'apple_juice', 'concord_grape_juice', 'peach_puree', 'olive_juice',
  // hot drinks
  'hot_apple_cider', 'hot_black_coffee', 'espresso',
  // sugar & sweeteners
  'simple_syrup', 'sugar', 'sugar_cube', 'brown_sugar', 'honey',
  // garnish, spice & pantry
  'mint', 'cinnamon_stick', 'clove', 'star_anise', 'salt', 'pepper', 'celery_salt', 'tabasco',
  'worcestershire_sauce', 'orange_flower_water', 'vanilla_extract', 'hot_chili_pepper', 'onion',
  'fresh_ginger', 'garnish_fruit', 'fruit_puree', 'sugar_cane_juice', 'grapefruit_soda',
  // house-made or specialty mixes we cannot ask the user to own
  'donns_mix', 'honey_mix', 'chamomile_cordial', 'elderflower_cordial',
  // egg & dairy (also gated by user preferences, see EGG_TYPES / DAIRY_TYPES)
  'egg_white', 'egg_yolk', 'whole_egg', 'cream', 'milk', 'half_and_half', 'coconut_milk', 'coconut_cream',
])

/** Ingredient types a user who avoids egg should not be offered recipes for. */
export const EGG_TYPES: ReadonlySet<string> = new Set(['egg_white', 'egg_yolk', 'whole_egg'])

/** Ingredient types a user who avoids dairy should not be offered recipes for. Coconut milk is plant-based. */
export const DAIRY_TYPES: ReadonlySet<string> = new Set(['cream', 'milk', 'half_and_half'])

export function isTrackedType(genericType: string): boolean {
  return !UNTRACKED_TYPES.has(genericType)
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
