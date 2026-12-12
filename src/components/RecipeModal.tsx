import { useState } from 'react'
import type { RecipeWithIngredients } from '../lib/matching'
import { scaleAmount } from '../hooks/useRecipeFilters'

interface RecipeModalProps {
  recipe: RecipeWithIngredients
  canMake: boolean
  units: 'oz' | 'ml'
  onClose: () => void
  onMakeDrink?: () => void
}

export function RecipeModal({ recipe, canMake, onClose, onMakeDrink }: RecipeModalProps) {
  const [scale, setScale] = useState(1)

  const steps = Array.isArray(recipe.steps) ? recipe.steps : []

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-gray-800">
        {/* Header */}
        <div className="sticky top-0 bg-gray-900 border-b border-gray-800 p-6 flex justify-between items-start">
          <div>
            <h2 className="text-3xl font-bold mb-2">{recipe.name}</h2>
            <div className="flex gap-2 items-center">
              <span className="text-sm bg-gray-700 px-2 py-1 rounded capitalize">{recipe.kind}</span>
              {canMake && <span className="text-sm bg-green-900/50 text-green-200 px-2 py-1 rounded">✓ You can make this</span>}
            </div>
          </div>
          <button onClick={onClose} className="text-2xl text-gray-400 hover:text-white">
            ✕
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Image */}
          {recipe.image_path && (
            <div className="h-64 bg-gray-800 rounded overflow-hidden">
              <img src={recipe.image_path} alt={recipe.name} className="w-full h-full object-cover" />
            </div>
          )}

          {/* Quick Info */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-gray-800/50 p-4 rounded">
              <p className="text-gray-400 text-sm">Glass</p>
              <p className="text-lg font-bold capitalize">{recipe.glass}</p>
            </div>
            {recipe.garnish && (
              <div className="bg-gray-800/50 p-4 rounded">
                <p className="text-gray-400 text-sm">Garnish</p>
                <p className="text-lg font-bold">{recipe.garnish}</p>
              </div>
            )}
          </div>

          {/* Scaling */}
          <div>
            <p className="font-bold mb-3">Scale Recipe</p>
            <div className="flex gap-2">
              {[1, 2, 4, 8].map((s) => (
                <button
                  key={s}
                  onClick={() => setScale(s)}
                  className={`px-4 py-2 rounded font-bold transition-colors ${
                    scale === s ? 'bg-bar-gold text-bar-dark' : 'bg-gray-700 hover:bg-gray-600'
                  }`}
                >
                  ×{s}
                </button>
              ))}
            </div>
          </div>

          {/* Ingredients */}
          <div>
            <p className="font-bold mb-3">Ingredients</p>
            <div className="space-y-2 bg-gray-800/30 p-4 rounded">
              {recipe.ingredients.map((ing, idx) => {
                const scaledAmount = scaleAmount(ing.amount, scale)
                const displayAmount =
                  scaledAmount !== null
                    ? `${scaledAmount.toFixed(1)} ${ing.unit}`
                    : `${ing.unit}`

                return (
                  <div key={idx} className="flex justify-between items-center py-2 border-b border-gray-700 last:border-0">
                    <div>
                      <p className="capitalize">{ing.generic_type}</p>
                      {ing.optional && <p className="text-xs text-gray-500">optional</p>}
                    </div>
                    <p className="font-mono font-bold text-bar-gold">{displayAmount}</p>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Method */}
          {steps.length > 0 && (
            <div>
              <p className="font-bold mb-3">Method</p>
              <ol className="space-y-3 bg-gray-800/30 p-4 rounded">
                {steps.map((step: any, idx: number) => (
                  <li key={idx} className="flex gap-3">
                    <span className="text-bar-gold font-bold">{idx + 1}.</span>
                    <span>{String(step)}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {/* Note */}
          {recipe.note && (
            <div className="bg-blue-900/20 border border-blue-700 p-4 rounded">
              <p className="text-sm text-blue-200">💡 {recipe.note}</p>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3">
            {canMake && onMakeDrink && (
              <button onClick={onMakeDrink} className="btn btn-primary flex-1">
                ✓ I Made This
              </button>
            )}
            <button onClick={onClose} className="btn btn-secondary flex-1">
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
