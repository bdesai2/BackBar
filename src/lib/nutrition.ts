import { GENERIC_PRODUCTS } from './referenceProducts'

/**
 * Rough strength and calorie estimates for a recipe, worked out from its ingredients.
 * They are approximations (typical ABV per ingredient type, ~20% ice melt), good for "about how strong is this".
 */

const OZ_PER_ML = 1 / 29.5735
const ML_PER_OZ = 29.5735
const ETHANOL_G_PER_ML = 0.789
const KCAL_PER_G_ETHANOL = 7
const DILUTION = 0.2

const ABV: Record<string, number> = {
  ...Object.fromEntries(GENERIC_PRODUCTS.map(([type, , , abv]) => [type, abv])),
  aguardiente: 40, bourbon_or_rye: 45, cognac_or_brandy: 40, scotch_whisky: 40, flavored_whiskey: 35,
  paan_liqueur: 20, pecan_liqueur: 20,
}

/** Calories per oz from everything except alcohol (sugar, juice, cream...). */
const KCAL_PER_OZ: Record<string, number> = {
  simple_syrup: 65, maple_syrup: 80, marmalade: 55, honey: 85, agave_nectar: 85, orgeat: 80, grenadine: 70, falernum: 55,
  passion_fruit_syrup: 65, raspberry_syrup: 65, sugar: 96, elderflower_cordial: 60,
  orange_juice: 13, grapefruit_juice: 11, cranberry_juice: 17, pineapple_juice: 16, lemon_juice: 7, lime_juice: 7,
  tomato_juice: 5, concord_grape_juice: 20, sugar_cane_juice: 22, hot_apple_cider: 14, fruit_puree: 18,
  coconut_cream: 130, cream: 100, egg_white: 15, egg_yolk: 90,
  cola: 12, ginger_ale: 9, ginger_beer: 11, grapefruit_soda: 12, tonic_water: 9,
  espresso: 1, hot_black_coffee: 0.5,
  campari: 22, aperol: 25, cynar: 18, fernet: 12, amaro: 28, absinthe: 0, grand_marnier: 28, galliano: 40,
  irish_cream: 55, coffee_liqueur: 55, amaretto: 55, drambuie: 55, creme_de_cassis: 60, creme_de_cacao: 55,
  white_creme_de_cacao: 55, creme_de_menthe: 55, sweet_vermouth: 14, dry_vermouth: 4, blanc_vermouth: 12,
  lillet_blanc: 10, sherry: 3, port: 20, sparkling_wine: 3, white_wine: 3, red_wine: 3,
}
const LIQUEUR_DEFAULT_KCAL = 35

const CATEGORY = new Map(GENERIC_PRODUCTS.map(([type, , category]) => [type, category]))

/** How much liquid one counted piece adds, in oz (0 for garnishes and herbs). */
const EA_OZ: Record<string, number> = { egg_white: 1, egg_yolk: 0.6, espresso: 1, sugar: 0.167 }
const UNIT_OZ: Record<string, number> = { dash: 0.03, drop: 0.002, barspoon: 0.125, tsp: 0.167, tbsp: 0.5, bottle: 25.36 }
/** Recipes made from a whole bottle (mulled wine) are batches; calories are given for one glass of this size. */
const BATCH_SERVING_OZ = 6
const TOP_OZ = 2

/** True for any ingredient type that contains alcohol (spirits, liqueurs, wine, beer, bitters...). */
export const isAlcoholic = (genericType: string): boolean => (ABV[genericType] ?? 0) > 0

export interface IngredientAmount {
  generic_type: string
  amount: number | null
  unit: string
  optional?: boolean
}

function ounces(ing: IngredientAmount): number {
  if (ing.unit === 'top') {
    return ing.generic_type in KCAL_PER_OZ || ing.generic_type === 'club_soda' || ing.generic_type in ABV ? TOP_OZ : 0
  }
  if (ing.amount === null || !Number.isFinite(ing.amount)) return 0
  if (ing.unit === 'oz') return ing.amount
  if (ing.unit === 'ml') return ing.amount * OZ_PER_ML
  if (ing.unit === 'ea') return ing.amount * (EA_OZ[ing.generic_type] ?? 0)
  return ing.amount * (UNIT_OZ[ing.unit] ?? 0)
}

export type StrengthLabel = 'Non-alcoholic' | 'Light' | 'Medium' | 'Strong'

/** In filter-chip order, mildest first. */
export const STRENGTHS: readonly StrengthLabel[] = ['Non-alcoholic', 'Light', 'Medium', 'Strong']

export interface DrinkStats {
  abv: number
  strength: StrengthLabel
  calories: number
}

export function strengthLabel(abv: number): StrengthLabel {
  if (abv < 0.5) return 'Non-alcoholic'
  if (abv < 8) return 'Light'
  if (abv < 18) return 'Medium'
  return 'Strong'
}

/** Estimated ABV and calories for one serving; null when the recipe has no measurable volume. */
export function drinkStats(ingredients: IngredientAmount[]): DrinkStats | null {
  let volume = 0
  let alcoholOz = 0
  let kcal = 0
  let batch = false
  for (const ing of ingredients) {
    if (ing.optional) continue
    if (ing.unit === 'bottle') batch = true
    const oz = ounces(ing)
    if (oz <= 0) continue
    volume += oz
    alcoholOz += (oz * (ABV[ing.generic_type] ?? 0)) / 100
    const perOz = KCAL_PER_OZ[ing.generic_type] ?? (CATEGORY.get(ing.generic_type) === 'liqueur' ? LIQUEUR_DEFAULT_KCAL : 0)
    kcal += oz * perOz
  }
  if (volume <= 0) return null
  // Batches are served warm or from the pot, not shaken over ice, so no ice melt is added.
  const total = batch ? volume : volume * (1 + DILUTION)
  const abv = (alcoholOz / total) * 100
  kcal += alcoholOz * ML_PER_OZ * ETHANOL_G_PER_ML * KCAL_PER_G_ETHANOL
  if (batch) kcal *= BATCH_SERVING_OZ / volume
  return { abv: Math.round(abv), strength: strengthLabel(abv), calories: Math.round(kcal / 5) * 5 }
}
