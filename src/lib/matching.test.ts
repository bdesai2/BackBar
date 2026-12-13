import { describe, it, expect } from 'vitest'
import {
  canMakeRecipe,
  canMakeRecipeWith,
  matchRecipes,
  rankShoppingByValue,
  missingIngredientsForRecipe,
  type Product,
  type RecipeWithIngredients,
} from './matching'

// Mock data
const mockProducts: Product[] = [
  {
    id: '1',
    created_at: '2024-01-01',
    brand: 'Monkey Shoulder',
    name: 'Monkey Shoulder',
    generic_type: 'blended_malt_scotch',
    category: 'spirit',
    abv: 40,
    upc: null,
    confirmed: true,
  },
  {
    id: '2',
    created_at: '2024-01-01',
    brand: 'Mr. Stacks',
    name: 'Amaretto',
    generic_type: 'amaretto',
    category: 'liqueur',
    abv: 15,
    upc: null,
    confirmed: true,
  },
  {
    id: '3',
    created_at: '2024-01-01',
    brand: 'Angostura',
    name: 'Aromatic Bitters',
    generic_type: 'angostura_aromatic',
    category: 'bitter',
    abv: 44.7,
    upc: null,
    confirmed: true,
  },
  {
    id: '4',
    created_at: '2024-01-01',
    brand: 'Empress',
    name: '1908 Indigo Gin',
    generic_type: 'gin',
    category: 'spirit',
    abv: 42,
    upc: null,
    confirmed: true,
  },
  {
    id: '5',
    created_at: '2024-01-01',
    brand: 'Leñez',
    name: 'Curaçao Blue',
    generic_type: 'triple_sec',
    category: 'liqueur',
    abv: 40,
    upc: null,
    confirmed: true,
  },
]

const mockRecipe1: RecipeWithIngredients = {
  id: 'godfather',
  created_at: '2024-01-01',
  user_id: null,
  name: 'Godfather',
  kind: 'classic',
  spec_hash: null,
  specs: {},
  glass: 'rocks',
  garnish: 'None',
  steps: ['Stir', 'Serve'],
  note: 'A classic',
  tested: false,
  rating: null,
  image_path: null,
  source: 'IBA',
  flavors: [],
  color: null,
  origin_country: null,
  ingredients: [
    {
      id: '1',
      created_at: '2024-01-01',
      recipe_id: 'godfather',
      generic_type: 'blended_malt_scotch',
      amount: 2.0,
      unit: 'oz',
      optional: false,
    },
    {
      id: '2',
      created_at: '2024-01-01',
      recipe_id: 'godfather',
      generic_type: 'amaretto',
      amount: 1.0,
      unit: 'oz',
      optional: false,
    },
  ],
}

const mockRecipe2: RecipeWithIngredients = {
  id: 'martini',
  created_at: '2024-01-01',
  user_id: null,
  name: 'Martini',
  kind: 'classic',
  spec_hash: null,
  specs: {},
  glass: 'coupe',
  garnish: 'Olive',
  steps: ['Stir', 'Strain'],
  note: 'A classic',
  tested: false,
  rating: null,
  image_path: null,
  source: 'IBA',
  flavors: [],
  color: null,
  origin_country: null,
  ingredients: [
    {
      id: '3',
      created_at: '2024-01-01',
      recipe_id: 'martini',
      generic_type: 'gin',
      amount: 2.0,
      unit: 'oz',
      optional: false,
    },
    {
      id: '4',
      created_at: '2024-01-01',
      recipe_id: 'martini',
      generic_type: 'triple_sec',
      amount: 0.5,
      unit: 'oz',
      optional: false,
    },
  ],
}

const mockRecipe3: RecipeWithIngredients = {
  id: 'optional-test',
  created_at: '2024-01-01',
  user_id: null,
  name: 'Recipe with Optional',
  kind: 'custom',
  spec_hash: null,
  specs: {},
  glass: 'rocks',
  garnish: null,
  steps: [],
  note: null,
  tested: false,
  rating: null,
  image_path: null,
  source: null,
  flavors: [],
  color: null,
  origin_country: null,
  ingredients: [
    {
      id: '5',
      created_at: '2024-01-01',
      recipe_id: 'optional-test',
      generic_type: 'blended_malt_scotch',
      amount: 2.0,
      unit: 'oz',
      optional: false,
    },
    {
      id: '6',
      created_at: '2024-01-01',
      recipe_id: 'optional-test',
      generic_type: 'angostura_aromatic',
      amount: 2.0,
      unit: 'dash',
      optional: true,
    },
  ],
}

describe('Matching Logic', () => {
  describe('canMakeRecipe', () => {
    it('returns true when user has all required ingredients', () => {
      const userInventory = [mockProducts[0], mockProducts[1]] // Scotch + Amaretto
      expect(canMakeRecipe(userInventory, mockRecipe1)).toBe(true)
    })

    it('returns false when user is missing ingredients', () => {
      const userInventory = [mockProducts[0]] // Only Scotch
      expect(canMakeRecipe(userInventory, mockRecipe1)).toBe(false)
    })

    it('ignores optional ingredients', () => {
      const userInventory = [mockProducts[0]] // Only Scotch, missing optional bitters
      expect(canMakeRecipe(userInventory, mockRecipe3)).toBe(true)
    })

    it('returns false for empty inventory', () => {
      expect(canMakeRecipe([], mockRecipe1)).toBe(false)
    })
  })

  describe('canMakeRecipeWith', () => {
    it('returns true if adding a product enables the recipe', () => {
      const userInventory = [mockProducts[0]] // Only Scotch
      expect(canMakeRecipeWith(userInventory, mockProducts[1], mockRecipe1)).toBe(true) // Add Amaretto
    })

    it('returns false if the product doesnt help', () => {
      const userInventory = [mockProducts[0]] // Only Scotch
      expect(canMakeRecipeWith(userInventory, mockProducts[3], mockRecipe1)).toBe(false) // Add Gin (doesn't help)
    })
  })

  describe('matchRecipes', () => {
    it('categorizes recipes correctly', () => {
      const userInventory = [mockProducts[0], mockProducts[1]] // Scotch + Amaretto
      const recipes = [mockRecipe1, mockRecipe2, mockRecipe3]

      const result = matchRecipes(userInventory, recipes)

      expect(result.canMake).toContain(mockRecipe1) // Has scotch + amaretto
      expect(result.canMake).toContain(mockRecipe3) // Has scotch (optional bitters)
      expect(result.canMake).not.toContain(mockRecipe2) // Missing gin + triple sec

      expect(result.oneAwayFrom).toHaveLength(0)
      expect(result.impossible).toContain(mockRecipe2)
    })

    it('identifies recipes one ingredient away', () => {
      const userInventory = [mockProducts[3]] // Only Gin
      const recipes = [mockRecipe2] // Needs gin + triple sec

      const result = matchRecipes(userInventory, recipes)

      expect(result.oneAwayFrom).toContain(mockRecipe2)
      expect(result.canMake).toHaveLength(0)
    })
  })

  describe('rankShoppingByValue', () => {
    it('ranks products by how many recipes they unlock', () => {
      const userInventory = [mockProducts[0]] // Only Scotch
      const recipes = [mockRecipe1, mockRecipe2] // Godfather (needs amaretto), Martini (needs gin + triple sec)
      const allProducts = mockProducts

      const result = rankShoppingByValue(userInventory, recipes, allProducts)

      // Amaretto should unlock Godfather (1 recipe)
      const amarettoRank = result.find((r) => r.product.id === '2')
      expect(amarettoRank?.unlockedCount).toBe(1)

      // Gin alone doesn't unlock Martini (also needs triple sec), so it is excluded from the ranking
      const ginRank = result.find((r) => r.product.id === '4')
      expect(ginRank).toBeUndefined()
    })

    it('excludes products already in inventory', () => {
      const userInventory = [mockProducts[0]] // Scotch
      const recipes = [mockRecipe1]
      const allProducts = mockProducts

      const result = rankShoppingByValue(userInventory, recipes, allProducts)

      // Scotch should not be in ranking
      expect(result.map((r) => r.product.id)).not.toContain('1')
    })

    it('sorts by unlocked count descending', () => {
      const userInventory: Product[] = []
      const recipes = [mockRecipe1, mockRecipe2] // Different recipes
      const allProducts = mockProducts

      const result = rankShoppingByValue(userInventory, recipes, allProducts)

      // Result should be sorted descending
      for (let i = 0; i < result.length - 1; i++) {
        expect(result[i].unlockedCount).toBeGreaterThanOrEqual(result[i + 1].unlockedCount)
      }
    })
  })

  describe('missingIngredientsForRecipe', () => {
    it('returns missing required ingredients', () => {
      const userInventory = [mockProducts[0]] // Only Scotch
      const missing = missingIngredientsForRecipe(userInventory, mockRecipe1)

      expect(missing).toHaveLength(1)
      expect(missing[0].generic_type).toBe('amaretto')
    })

    it('ignores optional ingredients', () => {
      const userInventory = [mockProducts[0]] // Only Scotch, missing optional bitters
      const missing = missingIngredientsForRecipe(userInventory, mockRecipe3)

      expect(missing).toHaveLength(0) // Optional bitters shouldn't be in missing
    })
  })
})
