import { useState, useMemo } from 'react'
import type { RecipeWithIngredients } from '../lib/matching'

export interface FilterOptions {
  kind: ('classic' | 'twist' | 'custom' | 'mocktail')[]
  status: ('canMake' | 'oneAway' | 'impossible')[]
  search: string
  units: 'oz' | 'ml'
}

export function useRecipeFilters(recipes: RecipeWithIngredients[], makeableRecipeIds: Set<string>, oneAwayRecipeIds: Set<string>) {
  const [filters, setFilters] = useState<FilterOptions>({
    kind: ['classic', 'twist', 'custom', 'mocktail'],
    status: ['canMake', 'oneAway', 'impossible'],
    search: '',
    units: 'oz',
  })

  const filtered = useMemo(() => {
    if (!recipes || recipes.length === 0) return []

    return recipes.filter((recipe) => {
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
  }, [recipes, filters, makeableRecipeIds, oneAwayRecipeIds])

  return { filters, setFilters, filtered }
}

export function convertAmount(amount: number | null, fromUnit: string, toUnit: 'oz' | 'ml'): string {
  if (amount === null) return 'as needed'

  const OZ_TO_ML = 29.5735

  if (toUnit === 'ml' && fromUnit === 'oz') {
    return (amount * OZ_TO_ML).toFixed(1)
  } else if (toUnit === 'oz' && fromUnit === 'ml') {
    return (amount / OZ_TO_ML).toFixed(2)
  }

  return amount.toString()
}

export function scaleAmount(amount: number | null, scale: number): number | null {
  if (amount === null) return null
  return amount * scale
}
