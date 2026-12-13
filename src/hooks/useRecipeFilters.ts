import { useState, useMemo } from 'react'
import type { RecipeWithIngredients } from '../lib/matching'
import { violatesPrefs, type DietPrefs } from '../lib/ingredients'
import { matchesTags, type TagFilters } from '../lib/recipeTags'
import { drinkStats, type StrengthLabel } from '../lib/nutrition'

export interface FilterOptions extends TagFilters {
  kind: ('classic' | 'modern' | 'twist' | 'custom' | 'mocktail')[]
  status: ('canMake' | 'oneAway' | 'impossible')[]
  search: string
  /** Empty = any strength. */
  strengths: StrengthLabel[]
}

const NO_DIET: DietPrefs = { no_egg: false, no_dairy: false }

export function useRecipeFilters(
  recipes: RecipeWithIngredients[],
  makeableRecipeIds: Set<string>,
  oneAwayRecipeIds: Set<string>,
  diet: DietPrefs = NO_DIET
) {
  const [filters, setFilters] = useState<FilterOptions>({
    kind: ['classic', 'modern', 'twist', 'custom', 'mocktail'],
    status: ['canMake', 'oneAway', 'impossible'],
    search: '',
    strengths: [],
    flavors: [],
    colors: [],
    countries: [],
  })

  const { no_egg, no_dairy } = diet

  const { filtered, hiddenByPrefs } = useMemo(() => {
    if (!recipes || recipes.length === 0) return { filtered: [], hiddenByPrefs: 0 }

    let hidden = 0
    const result = recipes.filter((recipe) => {
      // Egg/dairy preferences
      if (violatesPrefs(recipe.ingredients, { no_egg, no_dairy })) {
        hidden++
        return false
      }

      // Filter by kind
      if (!filters.kind.includes(recipe.kind as any)) return false

      // Filter by status
      const isMakeable = makeableRecipeIds.has(recipe.id)
      const isOneAway = oneAwayRecipeIds.has(recipe.id)
      const isImpossible = !isMakeable && !isOneAway

      const statusMatch =
        (isMakeable && filters.status.includes('canMake')) ||
        (isOneAway && filters.status.includes('oneAway')) ||
        (isImpossible && filters.status.includes('impossible'))

      if (!statusMatch) return false

      // Strength
      if (filters.strengths.length > 0) {
        const stats = drinkStats(recipe.ingredients)
        if (!stats || !filters.strengths.includes(stats.strength)) return false
      }

      // Flavor, colour and country
      if (!matchesTags(recipe, filters)) return false

      // Filter by search
      if (filters.search) {
        const q = filters.search.toLowerCase()
        return (
          recipe.name.toLowerCase().includes(q) ||
          recipe.ingredients.some((ing) => ing.generic_type.toLowerCase().includes(q))
        )
      }

      return true
    })
    return { filtered: result, hiddenByPrefs: hidden }
  }, [recipes, filters, makeableRecipeIds, oneAwayRecipeIds, no_egg, no_dairy])

  return { filters, setFilters, filtered, hiddenByPrefs }
}

export function scaleAmount(amount: number | null, scale: number): number | null {
  if (amount === null) return null
  return amount * scale
}
