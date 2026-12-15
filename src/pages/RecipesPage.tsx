import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useMatching } from '../hooks/useMatching'
import { useRecipeFilters } from '../hooks/useRecipeFilters'
import { usePrefs } from '../hooks/usePrefs'
import { useRecipeLog } from '../hooks/useRecipeLog'
import { COLORS, FLAVORS, countriesIn, flavorLabel } from '../lib/recipeTags'
import { STRENGTHS } from '../lib/nutrition'
import { Header } from '../components/Header'
import { RecipeCard } from '../components/RecipeCard'
import { RecipeModal } from '../components/RecipeModal'
import { MINE_FILTERS, parseMine, type MineFilter } from '../lib/recipeLog'
import { ingredientLabel } from '../lib/units'
import { missingIngredientsForRecipe, ownedNamesForRecipe, type RecipeWithIngredients } from '../lib/matching'

export function RecipesPage() {
  const { user } = useAuth()
  const { matching, ownedProducts = [], loading, error } = useMatching(user?.id ?? null)
  const { prefs, error: prefsError, update: updatePrefs } = usePrefs(user?.id ?? null)
  const { log, error: logError, markMade, rate, toggleFavorite, toggleWantToTry } = useRecipeLog(user?.id ?? null)
  const [selectedRecipe, setSelectedRecipe] = useState<RecipeWithIngredients | null>(null)
  const [allRecipes, setAllRecipes] = useState<RecipeWithIngredients[]>([])

  // Load all recipes
  useEffect(() => {
    if (matching) {
      setAllRecipes([
        ...matching.canMake,
        ...matching.oneAwayFrom,
        ...matching.impossible,
      ])
    }
  }, [matching])

  const makeableIds: Set<string> = new Set(matching?.canMake.map((r: RecipeWithIngredients) => r.id) ?? [])
  const oneAwayIds: Set<string> = new Set(matching?.oneAwayFrom.map((r: RecipeWithIngredients) => r.id) ?? [])

  const missingFor = (r: RecipeWithIngredients) =>
    makeableIds.has(r.id) ? [] : missingIngredientsForRecipe(ownedProducts, r).map((i) => i.generic_type)

  const { filters, setFilters, filtered, hiddenByPrefs } = useRecipeFilters(allRecipes, makeableIds, oneAwayIds, prefs, log)

  // The "Can make" bottom tab links here with ?status=canMake; plain /recipes shows everything.
  const [searchParams, setSearchParams] = useSearchParams()
  const statusParam = searchParams.get('status')
  const openId = searchParams.get('open')
  const ingredientParam = searchParams.get('ingredient')
  const mineParam = searchParams.get('mine')
  // The ingredient and "My drinks" filters live in the address, so they can be bookmarked and the back button works.
  useEffect(() => {
    setFilters((f) => ({ ...f, ingredient: ingredientParam, mine: parseMine(mineParam) }))
  }, [ingredientParam, mineParam, setFilters])

  const showIngredient = (genericType: string) => {
    setSelectedRecipe(null)
    setSearchParams((p) => {
      p.set('ingredient', genericType)
      return p
    })
    window.scrollTo?.({ top: 0 })
  }
  const clearIngredient = () =>
    setSearchParams((p) => {
      p.delete('ingredient')
      return p
    })
  const toggleMine = (id: MineFilter) =>
    setSearchParams((p) => {
      const now = parseMine(p.get('mine'))
      const next = now.includes(id) ? now.filter((x) => x !== id) : [...now, id]
      if (next.length > 0) p.set('mine', next.join(','))
      else p.delete('mine')
      return p
    })
  useEffect(() => {
    setFilters((f) => ({
      ...f,
      status: statusParam === 'canMake' ? ['canMake'] : ['canMake', 'oneAway', 'impossible'],
    }))
  }, [statusParam, setFilters])

  // Controlled so picking and un-picking chips never collapses the section.
  const [tagsOpen, setTagsOpen] = useState(false)
  const countries = countriesIn(allRecipes)
  const activeTagCount = filters.flavors.length + filters.colors.length + filters.countries.length
  const toggle = (key: 'flavors' | 'colors' | 'countries', value: string) =>
    setFilters((f) => ({
      ...f,
      [key]: f[key].includes(value) ? f[key].filter((x) => x !== value) : [...f[key], value],
    }))

  // /recipes?open=<id> (e.g. from "See it in Recipes" after saving) opens that recipe once it has loaded.
  useEffect(() => {
    if (!openId) return
    const found = allRecipes.find((r) => r.id === openId)
    if (found) {
      setSelectedRecipe(found)
      setSearchParams((p) => { p.delete('open'); return p }, { replace: true })
    }
  }, [openId, allRecipes, setSearchParams])

  if (loading) {
    return (
      <>
        <Header />
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-bar-gold mb-4"></div>
            <p className="text-gray-400">Loading recipes...</p>
          </div>
        </div>
      </>
    )
  }

  if (error) {
    return (
      <>
        <Header />
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <p className="text-red-400 mb-4">Error loading recipes</p>
            <p className="text-gray-400">{error}</p>
          </div>
        </div>
      </>
    )
  }

  return (
    <>
      <Header />
      <div className="max-w-7xl mx-auto px-4 py-12">
        {/* Title */}
        <div className="mb-8">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
            <h1 className="text-4xl font-bold">🍸 Recipes</h1>
            <div className="flex flex-wrap gap-2">
              <Link to="/import" className="btn btn-secondary text-sm">📥 Add a recipe</Link>
              <Link to="/create" className="btn btn-primary text-sm">✨ Create a drink</Link>
            </div>
          </div>
          <p className="text-gray-400">
            {filtered.length} recipe{filtered.length !== 1 ? 's' : ''} found
            {hiddenByPrefs > 0 && ` · ${hiddenByPrefs} hidden by your egg/dairy preferences`}
          </p>
          {prefsError && <p className="text-red-400 text-sm mt-2">{prefsError}</p>}
          {logError && <p className="text-red-400 text-sm mt-2">{logError}</p>}
        </div>

        {filters.ingredient && (
          <div className="mb-4 flex flex-wrap items-center gap-3" data-testid="ingredient-filter">
            <span className="neon-chip-on rounded px-3 py-1 text-sm">
              Drinks with {ingredientLabel(filters.ingredient)}
              <button type="button" aria-label="Clear ingredient filter" onClick={clearIngredient} className="ml-2 font-bold">✕</button>
            </span>
            <span className="text-sm text-gray-400">{filtered.length} found</span>
          </div>
        )}

        {/* Filters */}
        <div className="card mb-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Kind Filter */}
            <div>
              <p className="font-bold mb-3">Recipe Type</p>
              <div className="flex flex-wrap gap-2">
                {(['classic', 'modern', 'twist', 'custom', 'mocktail'] as const).map((kind) => (
                  <button
                    key={kind}
                    onClick={() => {
                      setFilters({
                        ...filters,
                        kind: filters.kind.includes(kind)
                          ? filters.kind.filter((k) => k !== kind)
                          : [...filters.kind, kind],
                      })
                    }}
                    className={`px-3 py-1 rounded text-sm transition-colors ${
                      filters.kind.includes(kind)
                        ? 'neon-chip-on'
                        : 'neon-chip'
                    }`}
                  >
                    {kind.charAt(0).toUpperCase() + kind.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            {/* Status Filter */}
            <div>
              <p className="font-bold mb-3">Can Make</p>
              <div className="flex flex-wrap gap-2">
                {(['canMake', 'oneAway', 'impossible'] as const).map((status) => {
                  const labels = {
                    canMake: 'Can Make',
                    oneAway: '1 Away',
                    impossible: 'Need More',
                  }
                  return (
                    <button
                      key={status}
                      onClick={() => {
                        setFilters({
                          ...filters,
                          status: filters.status.includes(status)
                            ? filters.status.filter((s) => s !== status)
                            : [...filters.status, status],
                        })
                      }}
                      className={`px-3 py-1 rounded text-sm transition-colors ${
                        filters.status.includes(status)
                          ? 'neon-chip-on'
                          : 'neon-chip'
                      }`}
                    >
                      {labels[status]}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Preferences */}
            <div>
              <p className="font-bold mb-3">Diet</p>
              <div className="flex flex-wrap gap-2">
                {([['no_egg', 'No egg'], ['no_dairy', 'No dairy']] as const).map(([key, label]) => (
                  <button
                    key={key}
                    aria-pressed={prefs[key]}
                    onClick={() => updatePrefs({ [key]: !prefs[key] })}
                    className={`px-3 py-1 rounded text-sm transition-colors ${
                      prefs[key] ? 'neon-chip-on' : 'neon-chip'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Strength */}
            <div>
              <p className="font-bold mb-3">Strength</p>
              <div className="flex flex-wrap gap-2">
                {STRENGTHS.map((strength) => (
                  <button
                    key={strength}
                    aria-pressed={filters.strengths.includes(strength)}
                    onClick={() =>
                      setFilters((f) => ({
                        ...f,
                        strengths: f.strengths.includes(strength)
                          ? f.strengths.filter((x) => x !== strength)
                          : [...f.strengths, strength],
                      }))
                    }
                    className={`px-3 py-1 rounded text-sm transition-colors ${
                      filters.strengths.includes(strength) ? 'neon-chip-on' : 'neon-chip'
                    }`}
                  >
                    {strength}
                  </button>
                ))}
              </div>
            </div>

            {/* Flavor, colour, country */}
            <details
              className="md:col-span-2 group"
              open={tagsOpen}
              onToggle={(e) => setTagsOpen((e.currentTarget as HTMLDetailsElement).open)}
            >
              <summary className="cursor-pointer font-bold select-none">
                Flavor, Color &amp; Origin
                {activeTagCount > 0 && <span className="ml-2 text-sm neon-text">{activeTagCount} selected</span>}
              </summary>
              <div className="mt-4 space-y-5">
                <div>
                  <p className="text-sm text-gray-400 mb-2">Flavor Profile</p>
                  <div className="flex flex-wrap gap-2">
                    {FLAVORS.map((flavor) => (
                      <button
                        key={flavor}
                        aria-pressed={filters.flavors.includes(flavor)}
                        onClick={() => toggle('flavors', flavor)}
                        className={`px-3 py-1 rounded text-sm transition-colors ${
                          filters.flavors.includes(flavor) ? 'neon-chip-on' : 'neon-chip'
                        }`}
                      >
                        {flavorLabel(flavor)}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-sm text-gray-400 mb-2">Color</p>
                  <div className="flex flex-wrap gap-2">
                    {COLORS.map((c) => (
                      <button
                        key={c.id}
                        aria-pressed={filters.colors.includes(c.id)}
                        onClick={() => toggle('colors', c.id)}
                        className={`px-3 py-1 rounded text-sm transition-colors inline-flex items-center gap-2 ${
                          filters.colors.includes(c.id) ? 'neon-chip-on' : 'neon-chip'
                        }`}
                      >
                        <span
                          aria-hidden
                          className="inline-block h-3 w-3 rounded-full ring-1 ring-white/40"
                          style={{ backgroundColor: c.swatch }}
                        />
                        {c.label}
                      </button>
                    ))}
                  </div>
                </div>
                {countries.length > 0 && (
                  <div>
                    <p className="text-sm text-gray-400 mb-2">Country of Origin</p>
                    <div className="flex flex-wrap gap-2">
                      {countries.map((country) => (
                        <button
                          key={country}
                          aria-pressed={filters.countries.includes(country)}
                          onClick={() => toggle('countries', country)}
                          className={`px-3 py-1 rounded text-sm transition-colors ${
                            filters.countries.includes(country) ? 'neon-chip-on' : 'neon-chip'
                          }`}
                        >
                          {country}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {activeTagCount > 0 && (
                  <button
                    onClick={() => setFilters((f) => ({ ...f, flavors: [], colors: [], countries: [] }))}
                    className="text-sm text-gray-400 underline"
                  >
                    Clear these filters
                  </button>
                )}
              </div>
            </details>

            {/* My drinks */}
            <div className="md:col-span-2">
              <p className="font-bold mb-3">My Drinks</p>
              <div className="flex flex-wrap gap-2">
                {MINE_FILTERS.map(({ id, label }) => (
                  <button
                    key={id}
                    aria-pressed={filters.mine.includes(id)}
                    onClick={() => toggleMine(id)}
                    className={`px-3 py-1 rounded text-sm transition-colors ${filters.mine.includes(id) ? 'neon-chip-on' : 'neon-chip'}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Search */}
            <div className="md:col-span-2">
              <input
                type="text"
                placeholder="Search recipes by name or ingredient..."
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                className="input w-full"
              />
            </div>
          </div>
        </div>

        {/* Recipe Grid */}
        {filtered.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-400 mb-4">No recipes found matching your filters</p>
            <button
              onClick={() => {
                setSearchParams((p) => {
                  p.delete('ingredient')
                  p.delete('mine')
                  return p
                })
                setFilters({
                  kind: ['classic', 'modern', 'twist', 'custom', 'mocktail'],
                  status: ['canMake', 'oneAway', 'impossible'],
                  search: '',
                  strengths: [],
                  ingredient: null,
                  mine: [],
                  flavors: [],
                  colors: [],
                  countries: [],
                })
              }}
              className="btn btn-secondary"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((recipe) => (
              <RecipeCard
                key={recipe.id}
                recipe={recipe}
                canMake={makeableIds.has(recipe.id)}
                oneAway={oneAwayIds.has(recipe.id)}
                units={prefs.units}
                missing={missingFor(recipe)}
                owned={ownedNamesForRecipe(ownedProducts, recipe)}
                log={log.get(recipe.id)}
                onIngredientClick={showIngredient}
                onToggleFavorite={() => toggleFavorite(recipe.id)}
                onRecipeClick={() => setSelectedRecipe(recipe)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Recipe Modal */}
      {selectedRecipe && (
        <RecipeModal
          recipe={selectedRecipe}
          canMake={makeableIds.has(selectedRecipe.id)}
          units={prefs.units}
          missing={missingFor(selectedRecipe)}
          owned={ownedNamesForRecipe(ownedProducts, selectedRecipe)}
          log={log.get(selectedRecipe.id)}
          onMade={() => markMade(selectedRecipe.id)}
          onRate={(n) => rate(selectedRecipe.id, n)}
          onToggleFavorite={() => toggleFavorite(selectedRecipe.id)}
          onToggleWantToTry={() => toggleWantToTry(selectedRecipe.id)}
          onIngredientClick={showIngredient}
          onClose={() => setSelectedRecipe(null)}
        />
      )}
    </>
  )
}
