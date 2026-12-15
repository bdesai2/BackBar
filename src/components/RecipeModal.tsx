import { useState } from 'react'
import type { RecipeWithIngredients } from '../lib/matching'
import { formatAmount, ingredientLabel, type UnitSystem } from '../lib/units'
import { extraIngredients } from '../lib/ingredients'
import { RecipePhoto } from './RecipeImage'
import { drinkStats } from '../lib/nutrition'
import { requestPhoto } from '../lib/recipePhotoApi'
import { isMade, lastMadeLabel, madeLabel, testedLabel, type LogEntry } from '../lib/recipeLog'
import { StarRating } from './StarRating'

interface RecipeModalProps {
  recipe: RecipeWithIngredients
  canMake: boolean
  units: UnitSystem
  /** Generic types of required ingredients the user lacks. */
  missing?: string[]
  /** Generic type -> name of the bottle the user owns for it. */
  owned?: Record<string, string>
  onClose: () => void
  /** This user's history with the recipe, and handlers to record it. */
  log?: LogEntry
  onMade?: () => void
  onRate?: (rating: number) => void
  onToggleFavorite?: () => void
  onToggleWantToTry?: () => void
  /** Click an ingredient to see the other drinks that use it. */
  onIngredientClick?: (genericType: string) => void
}

export function RecipeModal({ recipe, canMake, units, missing = [], owned = {}, onClose, log, onMade, onRate, onToggleFavorite, onToggleWantToTry, onIngredientClick }: RecipeModalProps) {
  const [scale, setScale] = useState(1)
  const [photoPath, setPhotoPath] = useState(recipe.image_path)
  const [photoState, setPhotoState] = useState<'idle' | 'working' | 'error'>('idle')
  const [photoError, setPhotoError] = useState<string | null>(null)
  const canMakePhoto = recipe.kind === 'custom' && !!recipe.user_id && !photoPath

  async function makePhoto() {
    setPhotoState('working')
    setPhotoError(null)
    try {
      setPhotoPath(await requestPhoto(recipe.id))
      setPhotoState('idle')
    } catch (e) {
      setPhotoState('error')
      setPhotoError(e instanceof Error ? e.message : 'Could not make a photo')
    }
  }
  const extras = extraIngredients(recipe.ingredients).map(ingredientLabel)
  const missingSet = new Set(missing)
  const stats = drinkStats(recipe.ingredients)

  const steps = Array.isArray(recipe.steps) ? recipe.steps : []

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="neon-panel rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-[#0a0e24] border-b border-white/10 p-6 flex justify-between items-start">
          <div>
            <h2 className="text-3xl font-bold mb-2">{recipe.name}</h2>
            <div className="flex gap-2 items-center">
              <span className="text-sm bg-gray-700 px-2 py-1 rounded capitalize">{recipe.kind}</span>
              {canMake && <span className="text-sm bg-green-900/50 text-green-200 px-2 py-1 rounded">✓ You can make this</span>}
            </div>
            {recipe.kind === 'modern' && recipe.source && (
              <p className="mt-2 text-sm text-gray-400" data-testid="recipe-credit">Created by {recipe.source}</p>
            )}
          </div>
          <button onClick={onClose} className="text-2xl text-gray-400 hover:text-white">
            ✕
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Image */}
          <div className="h-64 bg-gray-800 rounded overflow-hidden">
            <RecipePhoto path={photoPath} alt={recipe.name} large />
          </div>
          {canMakePhoto && (
            <div>
              <button type="button" className="btn btn-secondary text-sm" disabled={photoState === 'working'} onClick={makePhoto}>
                {photoState === 'working' ? 'Making your photo… (about 30 seconds)' : '📷 Make a photo'}
              </button>
              {photoError && <p role="alert" className="mt-2 text-sm text-rose-300">{photoError}</p>}
            </div>
          )}

          {/* Strength and calories (estimates) */}
          {stats && (
            <div className="grid grid-cols-2 gap-4" data-testid="recipe-stats">
              <div className="bg-gray-800/50 p-4 rounded">
                <p className="text-gray-400 text-sm">Strength</p>
                <p className="text-lg font-bold">
                  {stats.strength}
                  {stats.strength !== 'Non-alcoholic' && <span className="text-sm font-normal text-gray-300"> · ~{stats.abv}% ABV</span>}
                </p>
              </div>
              <div className="bg-gray-800/50 p-4 rounded">
                <p className="text-gray-400 text-sm">Calories</p>
                <p className="text-lg font-bold">~{stats.calories} <span className="text-sm font-normal text-gray-300">kcal</span></p>
              </div>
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
                    scale === s ? 'neon-chip-on' : 'neon-chip'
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
            {extras.length > 0 && (
              <p className="mb-3 rounded border border-amber-400/40 bg-amber-400/10 p-3 text-sm text-amber-100">
                🧂 Not tracked in your inventory, so check you have: {extras.join(', ').toLowerCase()}
              </p>
            )}
            <div className="space-y-2 bg-gray-800/30 p-4 rounded">
              {recipe.ingredients.map((ing, idx) => (
                <div
                  key={idx}
                  data-missing={missingSet.has(ing.generic_type) || undefined}
                  className={`flex justify-between items-center py-2 border-b border-gray-700 last:border-0 ${
                    missingSet.has(ing.generic_type) ? 'rounded bg-rose-500/15 px-2 text-rose-200 ring-1 ring-rose-400/50' : ''
                  }`}
                >
                  <div>
                    {onIngredientClick ? (
                      <button
                        type="button"
                        className="text-left underline decoration-dotted underline-offset-2 hover:text-white"
                        aria-label={`Drinks with ${ingredientLabel(ing.generic_type)}`}
                        onClick={() => onIngredientClick(ing.generic_type)}
                      >
                        {owned[ing.generic_type] ?? ingredientLabel(ing.generic_type)}
                      </button>
                    ) : (
                      <p>{owned[ing.generic_type] ?? ingredientLabel(ing.generic_type)}</p>
                    )}
                    {ing.optional && <p className="text-xs text-gray-500">optional</p>}
                  </div>
                  <p className="font-mono font-bold neon-text">{formatAmount(ing.amount, ing.unit, units, scale)}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Method */}
          {steps.length > 0 && (
            <div>
              <p className="font-bold mb-3">Method</p>
              <ol className="space-y-3 bg-gray-800/30 p-4 rounded">
                {steps.map((step: any, idx: number) => (
                  <li key={idx} className="flex gap-3">
                    <span className="neon-text font-bold">{idx + 1}.</span>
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

          {/* Your history */}
          {(onToggleFavorite || onToggleWantToTry) && (
            <div className="flex flex-wrap gap-2">
              {onToggleFavorite && (
                <button type="button" aria-pressed={!!log?.is_favorite} onClick={onToggleFavorite} className={`px-3 py-1 rounded text-sm ${log?.is_favorite ? 'neon-chip-on' : 'neon-chip'}`}>
                  {log?.is_favorite ? '♥ Favorite' : '♡ Favorite'}
                </button>
              )}
              {onToggleWantToTry && (
                <button type="button" aria-pressed={!!log?.want_to_try} onClick={onToggleWantToTry} className={`px-3 py-1 rounded text-sm ${log?.want_to_try ? 'neon-chip-on' : 'neon-chip'}`}>
                  {log?.want_to_try ? '🔖 Want to try' : '🔖 Add to want to try'}
                </button>
              )}
            </div>
          )}

          {(isMade(log) || testedLabel(recipe.kind, log)) && (
            <div className="rounded bg-gray-800/50 p-4" data-testid="recipe-log">
              <p className="text-sm text-gray-300">
                {[testedLabel(recipe.kind, log), madeLabel(log), isMade(log) && `last ${lastMadeLabel(log)}`].filter(Boolean).join(' · ')}
              </p>
              {isMade(log) && onRate && (
                <div className="mt-2">
                  <p className="mb-1 text-xs text-gray-400">How was it?</p>
                  <StarRating value={log.rating} onChange={onRate} />
                </div>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3">
            {onMade && (
              <button onClick={onMade} className="btn btn-primary flex-1">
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
