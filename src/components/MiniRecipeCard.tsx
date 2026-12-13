import type { RecipeWithIngredients } from '../lib/matching'
import { recipeImageUrl } from '../lib/units'
import { drinkStats } from '../lib/nutrition'
import { flavorLabel } from '../lib/recipeTags'
import { RecipeImage } from './RecipeImage'

interface MiniRecipeCardProps {
  recipe: RecipeWithIngredients
  /** A short line under the stats, e.g. what else the drink still needs. */
  note?: string
  onOpen: (recipe: RecipeWithIngredients) => void
}

/** A compact recipe card: photo, name, strength and a couple of flavor tags. Opens the full recipe when clicked. */
export function MiniRecipeCard({ recipe, note, onOpen }: MiniRecipeCardProps) {
  const stats = drinkStats(recipe.ingredients)
  const flavors = (recipe.flavors ?? []).slice(0, 2)
  return (
    <button
      type="button"
      onClick={() => onOpen(recipe)}
      aria-label={`Open ${recipe.name}`}
      className="card !p-2 text-left cursor-pointer hover:brightness-110 transition-all w-full"
    >
      <div className="h-20 bg-gray-800 rounded overflow-hidden mb-2">
        <RecipeImage src={recipeImageUrl(recipe.image_path)} alt={recipe.name} />
      </div>
      <h3 className="text-sm font-bold leading-tight">{recipe.name}</h3>
      {stats && (
        <p className="mt-0.5 text-[11px] text-gray-400" data-testid="mini-stats">
          {stats.strength}
          {stats.strength !== 'Non-alcoholic' && ` · ~${stats.abv}%`} · ~{stats.calories} kcal
        </p>
      )}
      {flavors.length > 0 && (
        <div className="mt-1 flex flex-wrap gap-1">
          {flavors.map((f) => (
            <span key={f} className="neon-chip rounded-full px-1.5 py-0.5 text-[10px]">{flavorLabel(f)}</span>
          ))}
        </div>
      )}
      {note && <p className="mt-1 text-[11px] text-amber-200/90">{note}</p>}
    </button>
  )
}
