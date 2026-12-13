import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useMatching } from '../hooks/useMatching'
import { usePrefs } from '../hooks/usePrefs'
import { Header } from '../components/Header'
import { createDrink, saveDrink } from '../lib/customDrinkApi'
import type { DrinkResult, GeneratedDrink, Mood, StrengthChoice } from '../lib/customDrink'
import { FLAVORS, flavorLabel } from '../lib/recipeTags'
import { drinkStats } from '../lib/nutrition'
import { GENERIC_PRODUCTS } from '../lib/referenceProducts'
import { isTrackedType } from '../lib/ingredients'
import { formatAmount, ingredientLabel, type UnitSystem } from '../lib/units'
import { ownedNamesForRecipe, type RecipeWithIngredients } from '../lib/matching'
import type { Product } from '../lib/matching'

const STRENGTHS: { id: StrengthChoice | null; label: string }[] = [
  { id: null, label: 'Any' }, { id: 'light', label: 'Light' }, { id: 'medium', label: 'Medium' }, { id: 'strong', label: 'Strong' },
]

const NOTES_MAX = 300

type SaveState = 'idle' | 'saving' | 'saved'

function DrinkPanel({
  drink, owned, units, saveState, savedId, saveError, onSave, heading,
}: {
  drink: GeneratedDrink
  owned: Record<string, string>
  units: UnitSystem
  saveState: SaveState
  savedId?: string
  saveError: string | null
  onSave: () => void
  heading?: string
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
            <span>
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

export function CreateDrinkPage() {
  const { user } = useAuth()
  const { recipes, ownedProducts, loading } = useMatching(user?.id ?? null)
  const { prefs } = usePrefs(user?.id ?? null)

  const [flavors, setFlavors] = useState<string[]>([])
  const [strength, setStrength] = useState<StrengthChoice | null>(null)
  const [base, setBase] = useState<string | null>(null)
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<DrinkResult | null>(null)
  const [usedMood, setUsedMood] = useState<Mood | null>(null)
  const [saves, setSaves] = useState<{ main: SaveState; upgrade: SaveState }>({ main: 'idle', upgrade: 'idle' })
  const [savedIds, setSavedIds] = useState<{ main?: string; upgrade?: string }>({})
  const [saveError, setSaveError] = useState<string | null>(null)

  const ownedTypes = useMemo(() => [...new Set(ownedProducts.map((p: Product) => p.generic_type))], [ownedProducts])
  const spiritTypes = useMemo(
    () => [...new Set(ownedProducts.filter((p: Product) => p.category === 'spirit').map((p: Product) => p.generic_type))],
    [ownedProducts]
  )
  const knownTypes = useMemo(() => {
    const t = new Set<string>(GENERIC_PRODUCTS.map(([type]) => type))
    for (const r of recipes) for (const i of r.ingredients) t.add(i.generic_type)
    return [...t].filter(isTrackedType)
  }, [recipes])

  const ownedNames = (drink: GeneratedDrink) =>
    ownedNamesForRecipe(ownedProducts, { ingredients: drink.ingredients } as unknown as RecipeWithIngredients)

  const toggleFlavor = (f: string) =>
    setFlavors((cur) => (cur.includes(f) ? cur.filter((x) => x !== f) : cur.length < 3 ? [...cur, f] : cur))

  async function generate() {
    if (!user) return
    setBusy(true)
    setError(null)
    setResult(null)
    setSaves({ main: 'idle', upgrade: 'idle' })
    setSavedIds({})
    setSaveError(null)
    const mood: Mood = { flavors, strength, base, notes: notes.replace(/\s+/g, ' ').trim() }
    try {
      const res = await createDrink({
        ownedBottleTypes: ownedTypes,
        knownTypes,
        avoidNames: recipes.map((r: RecipeWithIngredients) => r.name),
        mood,
        diet: { no_egg: prefs.no_egg, no_dairy: prefs.no_dairy },
      })
      setUsedMood(mood)
      setResult(res)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not create a drink')
    } finally {
      setBusy(false)
    }
  }

  async function save(which: 'main' | 'upgrade') {
    if (!user || !result || !usedMood) return
    const drink = which === 'main' ? result.drink : result.upgrade?.drink
    if (!drink) return
    setSaves((s) => ({ ...s, [which]: 'saving' }))
    setSaveError(null)
    try {
      const id = await saveDrink(user.id, drink, usedMood)
      setSavedIds((s) => ({ ...s, [which]: id }))
      setSaves((s) => ({ ...s, [which]: 'saved' }))
    } catch (e) {
      setSaves((s) => ({ ...s, [which]: 'idle' }))
      setSaveError(e instanceof Error ? e.message : 'Could not save')
    }
  }

  const notEnough = !loading && ownedTypes.length < 2

  return (
    <>
      <Header />
      <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        <div>
          <h1 className="text-3xl font-bold mb-2">✨ Create a drink</h1>
          <p className="text-gray-400">
            We'll invent a cocktail from the bottles you own. Your creations are private, and we'll also tell you which one bottle would unlock a more adventurous drink.
          </p>
        </div>

        {notEnough ? (
          <div className="card">
            <p className="mb-3">Add at least two bottles first so there is something to work with.</p>
            <Link to="/scan" className="btn btn-primary inline-block">Add bottles</Link>
          </div>
        ) : (
          <div className="card space-y-5">
            <div>
              <label htmlFor="notes" className="font-bold mb-2 block">
                Tell us more <span className="text-sm font-normal text-gray-400">(optional)</span>
              </label>
              <textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                maxLength={NOTES_MAX}
                rows={3}
                placeholder="An occasion, interests or tastes, e.g. 'Birthday for a friend who loves gardening and hates anything too sweet', or 'a cozy drink for a snowy night'"
                className="input w-full"
              />
              <p className="mt-1 text-xs text-gray-500 text-right">{notes.length}/{NOTES_MAX}</p>
            </div>
            <div>
              <p className="font-bold mb-2">Mood <span className="text-sm font-normal text-gray-400">(pick up to 3, or none to surprise you)</span></p>
              <div className="flex flex-wrap gap-2">
                {FLAVORS.map((f) => (
                  <button
                    key={f}
                    aria-pressed={flavors.includes(f)}
                    onClick={() => toggleFlavor(f)}
                    className={`px-3 py-1 rounded text-sm transition-colors ${flavors.includes(f) ? 'neon-chip-on' : 'neon-chip'}`}
                  >
                    {flavorLabel(f)}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="font-bold mb-2">Strength</p>
              <div className="flex flex-wrap gap-2">
                {STRENGTHS.map((s) => (
                  <button
                    key={s.label}
                    aria-pressed={strength === s.id}
                    onClick={() => setStrength(s.id)}
                    className={`px-3 py-1 rounded text-sm transition-colors ${strength === s.id ? 'neon-chip-on' : 'neon-chip'}`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
            {spiritTypes.length > 0 && (
              <div>
                <label htmlFor="base" className="font-bold mb-2 block">Base spirit</label>
                <select
                  id="base"
                  value={base ?? ''}
                  onChange={(e) => setBase(e.target.value || null)}
                  className="input w-full sm:w-auto"
                >
                  <option value="">Surprise me</option>
                  {spiritTypes.map((t) => <option key={t} value={t}>{ingredientLabel(t)}</option>)}
                </select>
              </div>
            )}
            <button className="btn btn-primary w-full sm:w-auto" disabled={busy || loading} onClick={generate}>
              {busy ? 'Mixing…' : result ? '🔁 Try another' : '✨ Create a drink'}
            </button>
            {error && <p className="text-red-400 text-sm" role="alert">{error}</p>}
          </div>
        )}

        {result && (
          <>
            <DrinkPanel
              drink={result.drink}
              owned={ownedNames(result.drink)}
              units={prefs.units}
              saveState={saves.main}
              savedId={savedIds.main}
              saveError={saveError}
              onSave={() => save('main')}
              heading="Made with what you have"
            />
            {result.upgrade ? (
              <div className="space-y-2">
                <p className="neon-text font-bold">
                  🛒 One bottle away: add {ingredientLabel(result.upgrade.bottle_type)}
                </p>
                <p className="text-sm text-gray-300">{result.upgrade.reason}</p>
                <DrinkPanel
                  drink={result.upgrade.drink}
                  owned={ownedNames(result.upgrade.drink)}
                  units={prefs.units}
                  saveState={saves.upgrade}
                  savedId={savedIds.upgrade}
                  saveError={null}
                  onSave={() => save('upgrade')}
                  heading={`Needs ${ingredientLabel(result.upgrade.bottle_type)}`}
                />
              </div>
            ) : (
              <p className="text-sm text-gray-400">No obvious one-bottle upgrade this time. Try another.</p>
            )}
          </>
        )}
      </div>
    </>
  )
}
