import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import {
  matchRecipes,
  rankShoppingByValue,
  type Product,
  type RecipeWithIngredients,
  type MatchingResult,
  type ShoppingItem,
} from '../lib/matching'

export interface UseMatchingResult {
  matching: MatchingResult | null
  shopping: ShoppingItem[] | null
  /** Everything fetched, for screens that rank or filter further. */
  recipes: RecipeWithIngredients[]
  ownedProducts: Product[]
  loading: boolean
  error: string | null
}

/**
 * React hook to fetch user inventory + recipes and run matching algorithm
 */
export function useMatching(userId: string | null): UseMatchingResult {
  const [matching, setMatching] = useState<MatchingResult | null>(null)
  const [shopping, setShopping] = useState<ShoppingItem[] | null>(null)
  const [recipes, setRecipes] = useState<RecipeWithIngredients[]>([])
  const [ownedProducts, setOwnedProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!userId) {
      setLoading(false)
      return
    }

    async function fetchAndMatch() {
      setLoading(true)
      setError(null)

      try {
        // Fetch user's inventory with product details
        const { data: inventoryData, error: invError } = await supabase
          .from('inventory')
          .select('*, products(*)')
          .eq('user_id', userId as string)

        if (invError) throw new Error(`Inventory fetch failed: ${invError.message}`)

        const userProducts = (inventoryData || []).map((inv: any) => inv.products).filter(Boolean) as Product[]

        // Fetch all recipes with their ingredients
        const { data: recipesData, error: recipesError } = await supabase
          .from('recipes')
          .select('*, recipe_ingredients(*)')

        if (recipesError) throw new Error(`Recipes fetch failed: ${recipesError.message}`)

        // Supabase nests ingredients under `recipe_ingredients`; the app expects `ingredients`
        const recipes = (recipesData || []).map(({ recipe_ingredients, ...recipe }: any) => ({
          ...recipe,
          ingredients: recipe_ingredients ?? [],
        })) as RecipeWithIngredients[]

        // Fetch all products (for shopping ranking)
        const { data: productsData, error: productsError } = await supabase
          .from('products')
          .select('*')

        if (productsError) throw new Error(`Products fetch failed: ${productsError.message}`)

        const allProducts = (productsData || []) as Product[]

        // Run matching algorithm
        setRecipes(recipes)
        setOwnedProducts(userProducts)
        const matchingResult = matchRecipes(userProducts, recipes)
        setMatching(matchingResult)

        // Run shopping ranking
        const shoppingRanking = rankShoppingByValue(userProducts, recipes, allProducts)
        setShopping(shoppingRanking)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error')
      } finally {
        setLoading(false)
      }
    }

    fetchAndMatch()
  }, [userId])

  return { matching, shopping, recipes, ownedProducts, loading, error }
}
