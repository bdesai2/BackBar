import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useMatching } from '../hooks/useMatching'
import { usePrefs } from '../hooks/usePrefs'
import { Header } from '../components/Header'
import { MiniRecipeCard } from '../components/MiniRecipeCard'
import { RecipeModal } from '../components/RecipeModal'
import { missingIngredientsForRecipe, ownedNamesForRecipe, rankPurchasesByType, type RecipeWithIngredients } from '../lib/matching'
import { ingredientLabel } from '../lib/units'

export function ShoppingPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { recipes, ownedProducts, loading, error } = useMatching(user?.id ?? null)
  const { prefs } = usePrefs(user?.id ?? null)

  const [selected, setSelected] = useState<RecipeWithIngredients | null>(null)
  const missingFor = (r: RecipeWithIngredients) => missingIngredientsForRecipe(ownedProducts, r).map((i) => i.generic_type)

  const ranked = useMemo(() => rankPurchasesByType(ownedProducts, recipes, prefs), [ownedProducts, recipes, prefs])

  return (
    <>
      <Header />
      <div className="max-w-3xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-2">🛒 Shopping list</h1>
        <p className="text-gray-400 mb-6">
          The bottles worth buying next, ranked by how many more drinks they let you make.
        </p>

        {loading && <p className="text-gray-400">Working out your list…</p>}
        {error && <p className="text-red-400">{error}</p>}

        {!loading && !error && ownedProducts.length === 0 && (
          <div className="card">
            <p className="mb-3">Your bar is empty, so everything is a candidate.</p>
            <Link to="/scan" className="btn btn-primary inline-block">Add bottles first</Link>
          </div>
        )}

        {!loading && !error && ownedProducts.length > 0 && ranked.length === 0 && (
          <div className="card">
            <p>🎉 Nothing to buy for now: every drink is either one you can already make or needs three or more new bottles.</p>
          </div>
        )}

        <ol className="space-y-4">
          {ranked.map((item, i) => (
            <li key={item.genericType} className="card">
              <div className="flex items-start gap-4">
                <span aria-hidden className="neon-text text-2xl font-bold w-8 shrink-0 text-center">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <h2 className="text-lg font-bold">
                    <Link to={`/recipes?ingredient=${encodeURIComponent(item.genericType)}`} className="hover:underline" title={`See every drink with ${ingredientLabel(item.genericType)}`}>
                      {ingredientLabel(item.genericType)}
                    </Link>
                  </h2>
                  <p className="text-sm text-gray-300">
                    {item.unlocks.length > 0 ? (
                      <>
                        Unlocks <strong className="neon-text">{item.unlocks.length}</strong>{' '}
                        drink{item.unlocks.length === 1 ? '' : 's'} right away
                      </>
                    ) : (
                      <>Doesn't finish a drink on its own</>
                    )}
                    {item.closer.length > 0 && <> · brings {item.closer.length} more one bottle closer</>}
                  </p>

                  {item.unlocks.length > 0 && (
                    <details className="mt-2 text-sm">
                      <summary className="cursor-pointer neon-text">See the drinks</summary>
                      <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 gap-2" data-testid="unlock-cards">
                        {item.unlocks.map((r) => <MiniRecipeCard key={r.id} recipe={r} onOpen={setSelected} />)}
                      </div>
                    </details>
                  )}
                  {item.closer.length > 0 && (
                    <details className="mt-2 text-sm">
                      <summary className="cursor-pointer text-gray-400">Also gets closer</summary>
                      <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 gap-2" data-testid="closer-cards">
                        {item.closer.map((r) => {
                          const rest = missingFor(r).filter((t) => t !== item.genericType).map(ingredientLabel)
                          return <MiniRecipeCard key={r.id} recipe={r} note={rest.length > 0 ? `Still needs ${rest.join(', ')}` : undefined} onOpen={setSelected} />
                        })}
                      </div>
                    </details>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ol>

        <p className="mt-6 text-xs text-gray-500">
          Any bottle of the right type works; we assume sugar, lemon, lime, eggs, herbs and pantry items. Egg and dairy drinks are skipped if you turned those off in Settings.
        </p>
      </div>

      {selected && (
        <RecipeModal
          recipe={selected}
          canMake={missingFor(selected).length === 0}
          units={prefs.units}
          missing={missingFor(selected)}
          owned={ownedNamesForRecipe(ownedProducts, selected)}
          onClose={() => setSelected(null)}
          onIngredientClick={(t) => navigate(`/recipes?ingredient=${encodeURIComponent(t)}`)}
        />
      )}
    </>
  )
}
