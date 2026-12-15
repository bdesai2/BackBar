import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useMatching } from '../hooks/useMatching'
import { usePrefs } from '../hooks/usePrefs'
import { Header } from '../components/Header'
import { DrinkPanel, type SaveState } from '../components/DrinkPanel'
import { importDrink, saveDrink } from '../lib/customDrinkApi'
import { requestPhoto } from '../lib/recipePhotoApi'
import { allKnownTypes, missingTypes, type GeneratedDrink, type ImportMeta } from '../lib/customDrink'
import { normalizeUrl } from '../lib/importUrl'
import { ownedNamesForRecipe, type RecipeWithIngredients } from '../lib/matching'

const TEXT_MAX = 2000

type Mode = 'link' | 'text'

export function ImportRecipePage() {
  const { user } = useAuth()
  const { recipes, ownedProducts, loading } = useMatching(user?.id ?? null)
  const { prefs } = usePrefs(user?.id ?? null)

  const [mode, setMode] = useState<Mode>('link')
  const [link, setLink] = useState('')
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [drink, setDrink] = useState<GeneratedDrink | null>(null)
  const [meta, setMeta] = useState<ImportMeta | null>(null)
  const [saveState, setSaveState] = useState<SaveState>('idle')
  const [savedId, setSavedId] = useState<string | undefined>()
  const [saveError, setSaveError] = useState<string | null>(null)

  const knownTypes = useMemo(() => allKnownTypes(recipes), [recipes])
  const ownedTypes = useMemo(() => [...new Set(ownedProducts.map((p) => p.generic_type))], [ownedProducts])

  const canImport = mode === 'link' ? link.trim().length > 0 : text.trim().length >= 10

  async function run() {
    setError(null)
    setDrink(null)
    setSaveState('idle')
    setSavedId(undefined)
    setSaveError(null)
    let url: string | undefined
    if (mode === 'link') {
      const normalized = normalizeUrl(link)
      if (!normalized) {
        setError('Enter a full https:// link to a recipe page.')
        return
      }
      url = normalized
    }
    setBusy(true)
    try {
      const result = await importDrink({ url, text: mode === 'text' ? text.replace(/[ \t]+/g, ' ').trim() : undefined, knownTypes })
      setDrink(result)
      setMeta(url ? { source: new URL(url).hostname.replace(/^www\./, ''), url } : { source: 'My own' })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not import that recipe')
    } finally {
      setBusy(false)
    }
  }

  async function save() {
    if (!user || !drink || !meta) return
    setSaveState('saving')
    setSaveError(null)
    try {
      const id = await saveDrink(user.id, drink, { flavors: [], strength: null, base: null }, meta)
      requestPhoto(id).catch(() => {})
      setSavedId(id)
      setSaveState('saved')
    } catch (e) {
      setSaveState('idle')
      setSaveError(e instanceof Error ? e.message : 'Could not save')
    }
  }

  // Say nothing about what is missing until the inventory has loaded, or everything would look missing.
  const missing = drink && !loading ? new Set(missingTypes(drink, ownedTypes)) : undefined
  const owned = drink ? ownedNamesForRecipe(ownedProducts, { ingredients: drink.ingredients } as unknown as RecipeWithIngredients) : {}

  return (
    <>
      <Header />
      <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        <div>
          <h1 className="text-3xl font-bold mb-2">📥 Add your own recipe</h1>
          <p className="text-gray-400">
            Paste a link to a recipe page, or describe the drink. We'll turn it into a recipe you can check against your bar. It's saved privately to your account.
          </p>
        </div>

        <div className="card space-y-4">
          <div className="flex gap-2" role="group" aria-label="Import from">
            {([['link', '🔗 From a link'], ['text', '✍️ Describe it']] as const).map(([id, label]) => (
              <button
                key={id}
                aria-pressed={mode === id}
                onClick={() => setMode(id)}
                className={`px-3 py-1 rounded text-sm transition-colors ${mode === id ? 'neon-chip-on' : 'neon-chip'}`}
              >
                {label}
              </button>
            ))}
          </div>

          {mode === 'link' ? (
            <div>
              <label htmlFor="recipe-link" className="font-bold mb-2 block">Recipe link</label>
              <input
                id="recipe-link"
                type="url"
                inputMode="url"
                value={link}
                onChange={(e) => setLink(e.target.value)}
                placeholder="https://example.com/best-old-fashioned"
                className="input w-full"
                maxLength={500}
              />
              <p className="mt-1 text-xs text-gray-500">Public pages only. If a site won't load, paste the recipe text instead.</p>
            </div>
          ) : (
            <div>
              <label htmlFor="recipe-text" className="font-bold mb-2 block">Recipe or description</label>
              <textarea
                id="recipe-text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                maxLength={TEXT_MAX}
                rows={6}
                placeholder="Paste a full recipe, or just describe it: 'a smoky mezcal sour with grapefruit and agave, served up'"
                className="input w-full"
              />
              <p className="mt-1 text-xs text-gray-500 text-right">{text.length}/{TEXT_MAX}</p>
            </div>
          )}

          <button className="btn btn-primary w-full sm:w-auto" disabled={busy || !canImport} onClick={run}>
            {busy ? 'Reading…' : drink ? '🔁 Import again' : '📥 Import recipe'}
          </button>
          {error && <p className="text-red-400 text-sm" role="alert">{error}</p>}
        </div>

        {drink && (
          <>
            <p className="text-sm text-gray-400">
              Check the amounts below, then save it.
              {missing && (missing.size > 0 ? ' Ingredients you do not have are highlighted.' : ' You have everything for this one.')}
            </p>
            <DrinkPanel
              drink={drink}
              owned={owned}
              units={prefs.units}
              missing={missing}
              saveState={saveState}
              savedId={savedId}
              saveError={saveError}
              onSave={save}
              heading={meta?.url ? `From ${meta.source}` : 'Your recipe'}
            />
          </>
        )}

        <p className="text-sm text-gray-400">
          Prefer to have one invented? <Link to="/create" className="underline">Create a drink</Link>.
        </p>
      </div>
    </>
  )
}
