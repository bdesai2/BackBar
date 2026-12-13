import type { Database } from '../types/database'
import { isTrackedType, ownedTypeSet, violatesPrefs, type DietPrefs } from './ingredients'

export type Product = Database['public']['Tables']['products']['Row']
export type Recipe = Database['public']['Tables']['recipes']['Row']
export type RecipeIngredient = Database['public']['Tables']['recipe_ingredients']['Row']
export type InventoryItem = Database['public']['Tables']['inventory']['Row']

export interface RecipeWithIngredients extends Recipe {
  ingredients: RecipeIngredient[]
}

export interface MatchingResult {
  canMake: RecipeWithIngredients[]
  oneAwayFrom: RecipeWithIngredients[]
  impossible: RecipeWithIngredients[]
}

export interface ShoppingItem {
  product: Product
  unlockedRecipes: string[] // recipe IDs
  unlockedCount: number
}

/**
 * Check if user can make a recipe given their inventory
 * @param userInventoryProducts - Products the user owns
 * @param recipe - Recipe with ingredients
 * @returns true if user has all required ingredients
 */
export function canMakeRecipe(
  userInventoryProducts: Product[],
  recipe: RecipeWithIngredients
): boolean {
  const userGenericTypes = ownedTypeSet(userInventoryProducts.map((p) => p.generic_type))

  return recipe.ingredients
    .filter((ing) => !ing.optional && isTrackedType(ing.generic_type)) // Required, bar-tracked ingredients only
    .every((ing) => userGenericTypes.has(ing.generic_type))
}

/**
 * Check if user can make a recipe if they had a specific product
 */
export function canMakeRecipeWith(
  userInventoryProducts: Product[],
  newProduct: Product,
  recipe: RecipeWithIngredients
): boolean {
  const productsWithNew = [...userInventoryProducts, newProduct]
  return canMakeRecipe(productsWithNew, recipe)
}

/**
 * Categorize recipes into: can make, 1 ingredient away, impossible
 */
export function matchRecipes(
  userInventoryProducts: Product[],
  recipes: RecipeWithIngredients[]
): MatchingResult {
  const canMake: RecipeWithIngredients[] = []
  const oneAwayFrom: RecipeWithIngredients[] = []
  const impossible: RecipeWithIngredients[] = []

  const userGenericTypes = ownedTypeSet(userInventoryProducts.map((p) => p.generic_type))

  recipes.forEach((recipe) => {
    const requiredIngredients = recipe.ingredients.filter(
      (ing) => !ing.optional && isTrackedType(ing.generic_type)
    )
    const missingIngredients = requiredIngredients.filter(
      (ing) => !userGenericTypes.has(ing.generic_type)
    )

    if (missingIngredients.length === 0) {
      canMake.push(recipe)
    } else if (missingIngredients.length === 1) {
      oneAwayFrom.push(recipe)
    } else {
      impossible.push(recipe)
    }
  })

  return { canMake, oneAwayFrom, impossible }
}

/**
 * Rank products by how many recipes they would unlock
 * Only considers products user doesn't have
 */
export function rankShoppingByValue(
  userInventoryProducts: Product[],
  recipes: RecipeWithIngredients[],
  allProducts: Product[]
): ShoppingItem[] {
  const userProductIds = new Set(userInventoryProducts.map((p) => p.id))

  // Only consider products user doesn't have
  const missingProducts = allProducts.filter((p) => !userProductIds.has(p.id))

  const rankings: ShoppingItem[] = missingProducts
    .map((product) => {
      const unlockedRecipes: string[] = []

      recipes.forEach((recipe) => {
        // Check if user can't currently make it, but could with this product
        if (!canMakeRecipe(userInventoryProducts, recipe)) {
          if (canMakeRecipeWith(userInventoryProducts, product, recipe)) {
            unlockedRecipes.push(recipe.id)
          }
        }
      })

      return {
        product,
        unlockedRecipes,
        unlockedCount: unlockedRecipes.length,
      }
    })
    .filter((item) => item.unlockedCount > 0) // Only show products that unlock recipes
    .sort((a, b) => b.unlockedCount - a.unlockedCount) // Sort by count descending

  return rankings
}

/**
 * Get detailed info about what's needed for a specific recipe
 */
export function recipeRequirements(recipe: RecipeWithIngredients) {
  return {
    required: recipe.ingredients.filter((ing) => !ing.optional),
    optional: recipe.ingredients.filter((ing) => ing.optional),
  }
}

/**
 * Find which ingredients are missing for a recipe
 */
export function missingIngredientsForRecipe(
  userInventoryProducts: Product[],
  recipe: RecipeWithIngredients
): RecipeIngredient[] {
  const userGenericTypes = ownedTypeSet(userInventoryProducts.map((p) => p.generic_type))

  return recipe.ingredients.filter(
    (ing) => !ing.optional && isTrackedType(ing.generic_type) && !userGenericTypes.has(ing.generic_type)
  )
}

/**
 * For each ingredient type in the recipe that the user covers, the name of the bottle they own
 * (e.g. rum -> "Bacardi Superior"). Types they lack are left out.
 */
export function ownedNamesForRecipe(
  userInventoryProducts: Product[],
  recipe: RecipeWithIngredients
): Record<string, string> {
  const names: Record<string, string> = {}
  for (const ing of recipe.ingredients) {
    if (names[ing.generic_type]) continue
    const direct = userInventoryProducts.find((p) => p.generic_type === ing.generic_type)
    const stand = direct ?? userInventoryProducts.find((p) => ownedTypeSet([p.generic_type]).has(ing.generic_type))
    if (stand) names[ing.generic_type] = stand.brand === 'Mixer' ? stand.name : `${stand.brand} ${stand.name}`
  }
  return names
}

export interface TypePurchase {
  /** The ingredient type to buy (any bottle of this type works). */
  genericType: string
  /** Recipes you could make right after buying it. */
  unlocks: RecipeWithIngredients[]
  /** Recipes that would then be only one bottle away. */
  closer: RecipeWithIngredients[]
}

/**
 * What to buy next, by ingredient type (not brand): types ranked by how many drinks they unlock now,
 * then by how many more they bring within one bottle. Recipes that break the diet prefs are ignored.
 */
export function rankPurchasesByType(
  userInventoryProducts: Product[],
  recipes: RecipeWithIngredients[],
  diet: DietPrefs = { no_egg: false, no_dairy: false }
): TypePurchase[] {
  const owned = ownedTypeSet(userInventoryProducts.map((p) => p.generic_type))
  const byType = new Map<string, TypePurchase>()

  for (const recipe of recipes) {
    if (violatesPrefs(recipe.ingredients, diet)) continue
    const missing = new Set(
      recipe.ingredients
        .filter((ing) => !ing.optional && isTrackedType(ing.generic_type) && !owned.has(ing.generic_type))
        .map((ing) => ing.generic_type)
    )
    if (missing.size === 0 || missing.size > 2) continue
    for (const type of missing) {
      const entry = byType.get(type) ?? { genericType: type, unlocks: [], closer: [] }
      ;(missing.size === 1 ? entry.unlocks : entry.closer).push(recipe)
      byType.set(type, entry)
    }
  }

  return [...byType.values()].sort(
    (a, b) =>
      b.unlocks.length - a.unlocks.length ||
      b.closer.length - a.closer.length ||
      a.genericType.localeCompare(b.genericType)
  )
}
