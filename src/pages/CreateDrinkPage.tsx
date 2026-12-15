import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useMatching } from '../hooks/useMatching'
import { usePrefs } from '../hooks/usePrefs'
import { Header } from '../components/Header'
import { createDrink, saveDrink } from '../lib/customDrinkApi'
import { requestPhoto } from '../lib/recipePhotoApi'
import { allKnownTypes, missingTypes, type DrinkResult, type GeneratedDrink, type Mood, type StrengthChoice } from '../lib/customDrink'
import { FLAVORS, flavorLabel } from '../lib/recipeTags'
import { DrinkPanel, type SaveState } from '../components/DrinkPanel'
import { isTrackedType } from '../lib/ingredients'
import { ingredientLabel } from '../lib/units'
import { ownedNamesForRecipe, type RecipeWithIngredients } from '../lib/matching'
import type { Product } from '../lib/matching'

const STRENGTHS: { id: StrengthChoice | null; label: string }[] = [
  { id: null, label: 'Any' }, { id: 'none', label: 'No alcohol' }, { id: 'light', label: 'Light' }, { id: 'medium', label: 'Medium' }, { id: 'strong', label: 'Strong' },
]

const NOTES_MAX = 300

type Which = 'main' | 'upgrade' | 'dream'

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
  const [saves, setSaves] = useState<Record<Which, SaveState>>({ main: 'idle', upgrade: 'idle', dream: 'idle' })
  const [savedIds, setSavedIds] = useState<Partial<Record<Which, string>>>({})
  const [saveError, setSaveError] = useState<{ which: Which; message: string } | null>(null)

  const ownedTypes = useMemo(() => [...new Set(ownedProducts.map((p: Product) => p.generic_type))], [ownedProducts])
  const spiritTypes = useMemo(
    () => [...new Set(ownedProducts.filter((p: Product) => p.category === 'spirit').map((p: Product) => p.generic_type))],
    [ownedProducts]
  )
  const knownTypes = useMemo(() => allKnownTypes(recipes).filter(isTrackedType), [recipes])

  const ownedNames = (drink: GeneratedDrink) =>
    ownedNamesForRecipe(ownedProducts, { ingredients: drink.ingredients } as unknown as RecipeWithIngredients)

  const toggleFlavor = (f: string) =>
    setFlavors((cur) => (cur.includes(f) ? cur.filter((x) => x !== f) : cur.length < 3 ? [...cur, f] : cur))

  async function generate() {
    if (!user) return
    setBusy(true)
    setError(null)
    setResult(null)
    setSaves({ main: 'idle', upgrade: 'idle', dream: 'idle' })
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

  async function save(which: Which) {
    if (!user || !result || !usedMood) return
    const drink = which === 'main' ? result.drink : which === 'dream' ? result.dream : result.upgrade?.drink
    if (!drink) return
    setSaves((s) => ({ ...s, [which]: 'saving' }))
    setSaveError(null)
    try {
      const id = await saveDrink(user.id, drink, usedMood)
      // Best effort: the recipe is saved either way, and its card offers a photo button if this fails.
      requestPhoto(id).catch(() => {})
      setSavedIds((s) => ({ ...s, [which]: id }))
      setSaves((s) => ({ ...s, [which]: 'saved' }))
    } catch (e) {
      setSaves((s) => ({ ...s, [which]: 'idle' }))
      setSaveError({ which, message: e instanceof Error ? e.message : 'Could not save' })
    }
  }

  const dreamMissing = result?.dream ? missingTypes(result.dream, ownedTypes) : []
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
          <p className="mt-2 text-sm text-gray-400">
            Already have a recipe? <Link to="/import" className="underline">Add one from a link or a description</Link>.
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
            {spiritTypes.length > 0 && strength !== 'none' && (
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
              saveError={saveError?.which === 'main' ? saveError.message : null}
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
                  saveError={saveError?.which === 'upgrade' ? saveError.message : null}
                  onSave={() => save('upgrade')}
                  heading={`Needs ${ingredientLabel(result.upgrade.bottle_type)}`}
                />
              </div>
            ) : (
              <p className="text-sm text-gray-400">No obvious one-bottle upgrade this time. Try another.</p>
            )}
            {result.dream && (
              <div className="space-y-2">
                <p className="neon-text font-bold">🌟 The dream version: anything goes</p>
                <p className="text-sm text-gray-300">
                  The best drink for your request, whatever is on your shelf.
                  {dreamMissing.length > 0
                    ? ` You'd need: ${dreamMissing.map(ingredientLabel).join(', ')}.`
                    : ' You already have everything for it.'}
                </p>
                <DrinkPanel
                  drink={result.dream}
                  owned={ownedNames(result.dream)}
                  units={prefs.units}
                  missing={new Set(dreamMissing)}
                  saveState={saves.dream}
                  savedId={savedIds.dream}
                  saveError={saveError?.which === 'dream' ? saveError.message : null}
                  onSave={() => save('dream')}
                  heading="Dream drink"
                />
              </div>
            )}
          </>
        )}
      </div>
    </>
  )
}
