import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useMatching } from '../hooks/useMatching'
import { usePrefs } from '../hooks/usePrefs'
import { useRecipeLog } from '../hooks/useRecipeLog'
import { Header } from '../components/Header'
import { RecipeCard } from '../components/RecipeCard'
import { RecipeModal } from '../components/RecipeModal'
import { MiniRecipeCard } from '../components/MiniRecipeCard'
import { STRENGTHS } from '../lib/nutrition'
import { flavorLabel } from '../lib/recipeTags'
import { ingredientLabel } from '../lib/units'
import { buildTasteProfile, hasTaste, MIN_SIGNALS } from '../lib/taste'
import { rankTonight, type Mood } from '../lib/tonight'
import { missingIngredientsForRecipe, ownedNamesForRecipe, type RecipeWithIngredients } from '../lib/matching'

const MOODS: Mood[] = ['any', ...STRENGTHS]
const MAX_PICKS = 8

export function TonightPage() {
  const { user } = useAuth()
  const { matching, recipes, ownedProducts = [], loading, error } = useMatching(user?.id ?? null)
  const { prefs } = usePrefs(user?.id ?? null)
  const { log, markMade, rate, toggleFavorite, toggleWantToTry } = useRecipeLog(user?.id ?? null)
  const [mood, setMood] = useState<Mood>('any')
  const [index, setIndex] = useState(0)
  const [open, setOpen] = useState<RecipeWithIngredients | null>(null)

  const profile = useMemo(() => buildTasteProfile(recipes ?? [], log), [recipes, log])
  const canMakeIds = useMemo(() => new Set(matching?.canMake.map((r) => r.id) ?? []), [matching])
  const picks = useMemo(
    () => rankTonight(recipes ?? [], { canMakeIds, log, profile, mood, diet: prefs }).slice(0, MAX_PICKS),
    [recipes, canMakeIds, log, profile, mood, prefs]
  )
  const current = picks.length > 0 ? picks[index % picks.length] : null
  const others = picks.filter((p) => p !== current).slice(0, 3)

  const pickMood = (m: Mood) => {
    setMood(m)
    setIndex(0)
  }

  if (loading) {
    return (
      <>
        <Header />
        <p className="py-24 text-center text-gray-400">Finding your drink…</p>
      </>
    )
  }
  if (error) {
    return (
      <>
        <Header />
        <p className="py-24 text-center text-red-400">Could not load your drinks: {error}</p>
      </>
    )
  }

  return (
    <>
      <Header />
      <div className="max-w-3xl mx-auto px-4 py-8 sm:py-12">
        <h1 className="text-3xl sm:text-4xl font-bold mb-1">🌙 What should I make tonight?</h1>
        <p className="text-gray-400 mb-5">
          {hasTaste(profile)
            ? 'Picked from what you can make now, tuned to your taste.'
            : 'Picked from what you can make now.'}
        </p>

        <div className="flex flex-wrap gap-2 mb-6" role="group" aria-label="How strong">
          {MOODS.map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mood === m}
              onClick={() => pickMood(m)}
              className={`rounded-full border px-3 py-1 text-sm ${mood === m ? 'border-bar-gold bg-bar-gold/20 text-bar-gold' : 'border-gray-600 text-gray-300'}`}
            >
              {m === 'any' ? 'Anything' : m}
            </button>
          ))}
        </div>

        {current ? (
          <section aria-label="Tonight's pick">
            <div data-testid="tonight-pick">
              <RecipeCard
                recipe={current.recipe}
                canMake
                oneAway={false}
                units={prefs.units}
                log={log.get(current.recipe.id)}
                onToggleFavorite={() => toggleFavorite(current.recipe.id)}
                onRecipeClick={setOpen}
              />
            </div>
            <ul className="mt-3 space-y-1 text-sm text-amber-200" data-testid="tonight-reasons">
              {current.reasons.map((r) => (
                <li key={r}>✦ {r}</li>
              ))}
            </ul>
            {picks.length > 1 && (
              <button type="button" className="btn btn-secondary mt-4" onClick={() => setIndex((i) => i + 1)}>
                🔀 Show me another
              </button>
            )}

            {others.length > 0 && (
              <>
                <h2 className="mt-8 mb-3 text-lg font-bold">Also good tonight</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {others.map((p) => (
                    <MiniRecipeCard key={p.recipe.id} recipe={p.recipe} note={p.reasons[0]} onOpen={setOpen} />
                  ))}
                </div>
              </>
            )}
          </section>
        ) : (
          <div className="card" data-testid="tonight-empty">
            {canMakeIds.size === 0 ? (
              <p className="text-gray-200">
                You can't make anything yet. <Link to="/inventory" className="underline text-bar-gold">Add your bottles</Link> or{' '}
                <Link to="/scan" className="underline text-bar-gold">scan them</Link>, and I'll pick a drink.
              </p>
            ) : (
              <p className="text-gray-200">
                Nothing you can make is {mood === 'any' ? 'a fit' : mood.toLowerCase()} right now. Try another strength.
              </p>
            )}
          </div>
        )}

        <section className="card mt-10" aria-label="Your taste" data-testid="taste-profile">
          <h2 className="text-lg font-bold mb-2">Your taste</h2>
          {hasTaste(profile) ? (
            <div className="space-y-2 text-sm">
              {profile.topFlavors.length > 0 && (
                <p>
                  <span className="text-gray-400">Flavors you reach for: </span>
                  {profile.topFlavors.map(flavorLabel).join(', ')}
                </p>
              )}
              {profile.topIngredients.length > 0 && (
                <p>
                  <span className="text-gray-400">Go-to bottles: </span>
                  {profile.topIngredients.map(ingredientLabel).join(', ')}
                </p>
              )}
              {profile.favoriteStrength && (
                <p>
                  <span className="text-gray-400">Usually: </span>
                  {profile.favoriteStrength.toLowerCase()} drinks
                </p>
              )}
              <p className="text-xs text-gray-500">Based on {profile.signals} drinks you have favorited, rated or made.</p>
            </div>
          ) : (
            <p className="text-sm text-gray-300">
              Heart a few drinks, mark ones you want to try, or rate drinks you have made. After {MIN_SIGNALS} I'll learn what you like
              {profile.signals > 0 ? ` (${profile.signals} so far)` : ''}.
            </p>
          )}
        </section>
      </div>

      {open && (
        <RecipeModal
          recipe={open}
          canMake={canMakeIds.has(open.id)}
          units={prefs.units}
          missing={canMakeIds.has(open.id) ? [] : missingIngredientsForRecipe(ownedProducts, open).map((i) => i.generic_type)}
          owned={ownedNamesForRecipe(ownedProducts, open)}
          log={log.get(open.id)}
          onMade={() => markMade(open.id)}
          onRate={(n) => rate(open.id, n)}
          onToggleFavorite={() => toggleFavorite(open.id)}
          onToggleWantToTry={() => toggleWantToTry(open.id)}
          onClose={() => setOpen(null)}
        />
      )}
    </>
  )
}
