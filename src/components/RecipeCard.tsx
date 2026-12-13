import { useState } from 'react'
import type { RecipeWithIngredients } from '../lib/matching'
import { formatAmount, ingredientLabel, recipeImageUrl, type UnitSystem } from '../lib/units'
import { extraIngredients } from '../lib/ingredients'
import { RecipeImage } from './RecipeImage'

interface RecipeCardProps {
  recipe: RecipeWithIngredients
  canMake: boolean
  oneAway: boolean
  units: UnitSystem
  onRecipeClick: (recipe: RecipeWithIngredients) => void
}

export function RecipeCard({ recipe, canMake, oneAway, units, onRecipeClick }: RecipeCardProps) {
  const [scale, setScale] = useState(1)
  const extras = extraIngredients(recipe.ingredients).map(ingredientLabel)

  const getStatusBadge = () => {
    if (canMake) return <span className="text-xs bg-green-900/50 text-green-200 px-2 py-1 rounded">✓ Can Make{extras.length > 0 && ' + mixers'}</span>
    if (oneAway) return <span className="text-xs bg-blue-900/50 text-blue-200 px-2 py-1 rounded">1 Away</span>
    return <span className="text-xs bg-gray-700 text-gray-300 px-2 py-1 rounded">Need More</span>
  }

  return (
    <div
      onClick={() => onRecipeClick(recipe)}
      className="card cursor-pointer transform hover:scale-105"
    >
      {/* Image */}
      <div className="mb-4 h-40 bg-gray-800 rounded overflow-hidden">
        <RecipeImage src={recipeImageUrl(recipe.image_path)} alt={recipe.name} />
      </div>

      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="text-lg font-bold">{recipe.name}</h3>
          <p className="text-xs text-gray-400 capitalize">{recipe.kind}</p>
        </div>
        {getStatusBadge()}
      </div>

      {/* Glass & Garnish */}
      <div className="text-sm text-gray-300 mb-3 space-y-1">
        <p>🥃 {recipe.glass}</p>
        {recipe.garnish && <p>✨ {recipe.garnish}</p>}
      </div>

      {/* Ingredients Preview */}
      <div className="mb-4 p-3 bg-gray-800/50 rounded text-sm">
        <p className="font-medium mb-2">Ingredients ({recipe.ingredients.length}):</p>
        <div className="space-y-1 text-gray-300">
          {recipe.ingredients.slice(0, 3).map((ing, idx) => (
            <div key={idx} className="text-xs">
              • {ingredientLabel(ing.generic_type)} - {formatAmount(ing.amount, ing.unit, units, scale)}
              {ing.optional && ' (optional)'}
            </div>
          ))}
          {recipe.ingredients.length > 3 && (
            <div className="text-xs text-gray-500">+ {recipe.ingredients.length - 3} more...</div>
          )}
        </div>
        {extras.length > 0 && (
          <p className="mt-2 text-xs text-amber-200/90">🧂 Also need on hand: {extras.join(', ').toLowerCase()}</p>
        )}
      </div>

      {/* Scaling Controls */}
      <div className="flex gap-1 mb-3">
        {[1, 2, 4, 8].map((s) => (
          <button
            key={s}
            onClick={(e) => {
              e.stopPropagation()
              setScale(s)
            }}
            className={`flex-1 py-1 text-xs rounded transition-colors ${
              scale === s ? 'neon-chip-on' : 'neon-chip'
            }`}
          >
            ×{s}
          </button>
        ))}
      </div>

      {/* Click to View */}
      <button className="btn btn-primary text-sm w-full">View Recipe</button>
    </div>
  )
}
