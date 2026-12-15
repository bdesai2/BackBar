import { useState } from 'react'
import type { RecipeWithIngredients } from '../lib/matching'
import { formatAmount, ingredientLabel, type UnitSystem } from '../lib/units'
import { extraIngredients } from '../lib/ingredients'
import { RecipePhoto } from './RecipeImage'
import { drinkStats } from '../lib/nutrition'
import { flavorLabel } from '../lib/recipeTags'
import { madeLabel, testedLabel, type LogEntry } from '../lib/recipeLog'

interface RecipeCardProps {
  recipe: RecipeWithIngredients
  canMake: boolean
  oneAway: boolean
  units: UnitSystem
  /** Generic types of required ingredients the user lacks. */
  missing?: string[]
  /** Generic type -> name of the bottle the user owns for it. */
  owned?: Record<string, string>
  /** This user's history with the recipe. */
  log?: LogEntry
  /** Click an ingredient to see the other drinks that use it. */
  onIngredientClick?: (genericType: string) => void
  onToggleFavorite?: () => void
  onRecipeClick: (recipe: RecipeWithIngredients) => void
}

export function RecipeCard({ recipe, canMake, oneAway, units, missing = [], owned = {}, log, onIngredientClick, onToggleFavorite, onRecipeClick }: RecipeCardProps) {
  const [scale, setScale] = useState(1)
  const extras = extraIngredients(recipe.ingredients).map(ingredientLabel)
  const stats = drinkStats(recipe.ingredients)
  const flavors = recipe.flavors ?? []
  const missingSet = new Set(missing)
  // Show what you lack first, so it is visible even in the short preview.
  const preview = [...recipe.ingredients].sort(
    (a, b) => Number(missingSet.has(b.generic_type)) - Number(missingSet.has(a.generic_type))
  )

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
      <div className="relative mb-4 h-40 bg-gray-800 rounded overflow-hidden">
        <RecipePhoto path={recipe.image_path} alt={recipe.name} />
        {onToggleFavorite && (
          <button
            type="button"
            aria-label={log?.is_favorite ? `Remove ${recipe.name} from favorites` : `Add ${recipe.name} to favorites`}
            aria-pressed={!!log?.is_favorite}
            onClick={(e) => {
              e.stopPropagation()
              onToggleFavorite()
            }}
            className="absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-xl leading-none hover:bg-black/80"
          >
            <span aria-hidden className={log?.is_favorite ? 'text-rose-400' : 'text-gray-300'}>{log?.is_favorite ? '♥' : '♡'}</span>
          </button>
        )}
      </div>

      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="text-lg font-bold">{recipe.name}</h3>
          <p className="text-xs text-gray-400 capitalize">{recipe.kind}</p>
          {(testedLabel(recipe.kind, log) || madeLabel(log)) && (
            <p className="text-xs text-amber-200" data-testid="recipe-log-badge">
              {[testedLabel(recipe.kind, log), madeLabel(log)].filter(Boolean).join(' · ')}
            </p>
          )}
          {recipe.kind === 'modern' && recipe.source && (
            <p className="text-xs text-gray-400" data-testid="recipe-credit">Created by {recipe.source}</p>
          )}
          {(flavors.length > 0 || recipe.origin_country) && (
            <div className="mt-2 flex flex-wrap gap-1.5" data-testid="recipe-tags">
              {flavors.map((f) => (
                <span key={f} className="neon-chip rounded-full px-2 py-0.5 text-[11px]">{flavorLabel(f)}</span>
              ))}
              {recipe.origin_country && (
                <span className="rounded-full border border-white/20 px-2 py-0.5 text-[11px] text-gray-300">
                  📍 {recipe.origin_country}
                </span>
              )}
            </div>
          )}
        </div>
        {getStatusBadge()}
      </div>

      {/* Glass & Garnish */}
      <div className="text-sm text-gray-300 mb-3 space-y-1">
        {stats && (
          <p data-testid="recipe-stats">
            💪 {stats.strength}
            {stats.strength !== 'Non-alcoholic' && ` · ~${stats.abv}% ABV`} · 🔥 ~{stats.calories} kcal
          </p>
        )}
        <p>🥃 {recipe.glass}</p>
        {recipe.garnish && <p>✨ {recipe.garnish}</p>}
      </div>

      {/* Ingredients Preview */}
      <div className="mb-4 p-3 bg-gray-800/50 rounded text-sm">
        <p className="font-medium mb-2">Ingredients ({recipe.ingredients.length}):</p>
        <div className="space-y-1 text-gray-300">
          {preview.slice(0, Math.max(3, missing.length)).map((ing, idx) => {
            const isMissing = missingSet.has(ing.generic_type)
            return (
              <div
                key={idx}
                data-missing={isMissing || undefined}
                className={`text-xs ${isMissing ? 'rounded bg-rose-500/15 px-1.5 py-0.5 text-rose-200 ring-1 ring-rose-400/50' : ''}`}
              >
                • {onIngredientClick ? (
                  <button
                    type="button"
                    className="underline decoration-dotted underline-offset-2 hover:text-white"
                    aria-label={`Drinks with ${ingredientLabel(ing.generic_type)}`}
                    onClick={(e) => {
                      e.stopPropagation()
                      onIngredientClick(ing.generic_type)
                    }}
                  >
                    {owned[ing.generic_type] ?? ingredientLabel(ing.generic_type)}
                  </button>
                ) : (
                  owned[ing.generic_type] ?? ingredientLabel(ing.generic_type)
                )} - {formatAmount(ing.amount, ing.unit, units, scale)}
                {ing.optional && ' (optional)'}
              </div>
            )
          })}
          {recipe.ingredients.length > Math.max(3, missing.length) && (
            <div className="text-xs text-gray-500">+ {recipe.ingredients.length - Math.max(3, missing.length)} more...</div>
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
