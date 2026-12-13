import { Link } from 'react-router-dom'
import { drinkStats } from '../lib/nutrition'
import { flavorLabel } from '../lib/recipeTags'
import { formatAmount, ingredientLabel, type UnitSystem } from '../lib/units'
import type { GeneratedDrink } from '../lib/customDrink'

export type SaveState = 'idle' | 'saving' | 'saved'

export function DrinkPanel({
  drink, owned, units, saveState, savedId, saveError, onSave, heading, missing,
}: {
  drink: GeneratedDrink
  owned: Record<string, string>
  units: UnitSystem
  saveState: SaveState
  savedId?: string
  saveError: string | null
  onSave: () => void
  heading?: string
  /** Ingredient types the user does not have, highlighted in the list. */
  missing?: ReadonlySet<string>
}) {
  const stats = drinkStats(drink.ingredients)
  return (
    <article className="card" data-testid="drink-panel">
      {heading && <p className="text-xs uppercase tracking-wide neon-text mb-1">{heading}</p>}
      <h2 className="text-2xl font-bold">{drink.name}</h2>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {drink.flavors.map((f) => (
          <span key={f} className="neon-chip rounded-full px-2 py-0.5 text-[11px]">{flavorLabel(f)}</span>
        ))}
      </div>
      {stats && (
        <p className="mt-3 text-sm text-gray-300">
          💪 {stats.strength}
          {stats.strength !== 'Non-alcoholic' && ` · ~${stats.abv}% ABV`} · 🔥 ~{stats.calories} kcal · 🥃 {drink.glass}
        </p>
      )}
      <ul className="mt-4 space-y-1 text-sm">
        {drink.ingredients.map((ing, i) => (
          <li key={i} className="flex justify-between gap-3 border-b border-white/10 py-1 last:border-0">
            <span className={missing?.has(ing.generic_type) ? 'text-rose-300' : undefined} data-missing={missing?.has(ing.generic_type) ? 'true' : undefined}>
              {owned[ing.generic_type] ?? ingredientLabel(ing.generic_type)}
              {ing.optional && <span className="text-gray-500"> (optional)</span>}
            </span>
            <span className="font-mono neon-text">{formatAmount(ing.amount, ing.unit, units)}</span>
          </li>
        ))}
      </ul>
      {drink.garnish && <p className="mt-3 text-sm text-gray-300">✨ {drink.garnish}</p>}
      <ol className="mt-3 list-decimal pl-5 text-sm text-gray-200 space-y-1">
        {drink.steps.map((s, i) => <li key={i}>{s}</li>)}
      </ol>
      {drink.note && <p className="mt-3 text-sm text-blue-200">💡 {drink.note}</p>}
      <div className="mt-4 flex items-center gap-3">
        <button className="btn btn-primary" disabled={saveState !== 'idle'} onClick={onSave}>
          {saveState === 'saved' ? '✓ Saved to your recipes' : saveState === 'saving' ? 'Saving…' : 'Save to my recipes'}
        </button>
        {saveState === 'saved' && <Link to={savedId ? `/recipes?open=${savedId}` : '/recipes'} className="text-sm underline text-gray-300">See it in Recipes</Link>}
      </div>
      {saveError && <p className="mt-2 text-sm text-red-400">{saveError}</p>}
    </article>
  )
}
