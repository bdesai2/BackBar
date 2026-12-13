import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useInventory, type FillLevel } from '../hooks/useInventory'
import { Header } from '../components/Header'
import { searchEverything, type SearchResult } from '../lib/productSearch'
import { BREW_TYPES, JUICE_TYPES, SODA_TYPES } from '../lib/ingredients'
import { ingredientLabel } from '../lib/units'
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  DISPLAY_LABELS,
  groupByCategory,
  mixerProduct,
  normalizeGenericType,
  type Category,
} from '../lib/inventory'

const FILL_LEVELS: FillLevel[] = ['full', 'partial', 'low']

export function InventoryPage() {
  const { user } = useAuth()
  const { items, catalog, loading, error, addProduct, createAndAdd, remove, setFill, importStarterBar } =
    useInventory(user?.id ?? null)

  const [query, setQuery] = useState('')
  const [showNew, setShowNew] = useState(false)
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState({ brand: '', name: '', generic_type: '', category: 'spirit' as Category, abv: '' })

  const ownedIds = useMemo(() => new Set(items.map((i) => i.product_id)), [items])
  const results = useMemo(() => searchEverything(catalog, query, ownedIds), [catalog, query, ownedIds])

  const addResult = (r: SearchResult) =>
    r.product
      ? addProduct(r.product.id)
      : createAndAdd({ brand: r.brand, name: r.name, generic_type: r.generic_type, category: r.category, abv: r.abv })
  const genericTypes = useMemo(() => [...new Set(catalog.map((p) => p.generic_type))].sort(), [catalog])
  const groups = useMemo(() => groupByCategory(items), [items])

  const run = async (fn: () => Promise<string | null>) => {
    setBusy(true)
    await fn()
    setBusy(false)
  }

  const submitNew = () =>
    run(async () => {
      const abv = form.abv.trim() === '' ? null : Number(form.abv)
      const msg = await createAndAdd({
        brand: form.brand.trim(),
        name: form.name.trim(),
        generic_type: normalizeGenericType(form.generic_type),
        category: form.category,
        abv: abv !== null && Number.isFinite(abv) ? abv : null,
      })
      if (!msg) {
        setForm({ brand: '', name: '', generic_type: '', category: 'spirit', abv: '' })
        setShowNew(false)
        setQuery('')
      }
      return msg
    })

  const formValid = form.brand.trim() && form.name.trim() && normalizeGenericType(form.generic_type)

  return (
    <>
      <Header />
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <h1 className="text-4xl font-bold mb-2">📦 My Inventory</h1>
            <p className="text-gray-400">
              {items.length} item{items.length !== 1 ? 's' : ''} ·{' '}
              <Link to="/recipes" className="neon-text hover:underline">
                See what you can make
              </Link>
            </p>
          </div>
        </div>

        {error && <p className="text-red-400 mb-4">{error}</p>}

        {/* Add */}
        <div className="card mb-8">
          <div className="flex items-center justify-between mb-3">
            <p className="font-bold">Add a bottle</p>
            <Link to="/scan" className="btn btn-secondary text-sm">📸 Scan a photo</Link>
          </div>
          <input
            type="text"
            className="input w-full"
            placeholder="Search any liquor, liqueur, bitters or mixer (e.g. tanqueray, tequila, ginger beer)…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />

          {query.trim() && (
            <ul className="mt-3 divide-y divide-gray-800">
              {results.map((r) => (
                <li key={r.key} className="flex items-center justify-between gap-3 py-2">
                  <span className="min-w-0">
                    <span className="font-medium">
                      {r.source === 'generic' ? r.name : `${r.brand} ${r.name !== r.brand ? r.name : ''}`}
                    </span>{' '}
                    <span className="text-sm text-gray-400">
                      · {r.generic_type.replace(/_/g, ' ')}
                      {r.source === 'generic' && ' · any brand'}
                      {r.product && !r.product.confirmed && ' · unconfirmed'}
                    </span>
                  </span>
                  <button className="btn btn-primary text-sm shrink-0" disabled={busy} onClick={() => run(() => addResult(r))}>
                    Add
                  </button>
                </li>
              ))}
              {results.length === 0 && <li className="py-2 text-gray-400 text-sm">No matches. Try another spelling, a type like "tequila", or add it below.</li>}
            </ul>
          )}

          <button
            className="text-sm neon-text hover:underline mt-3"
            onClick={() => {
              setShowNew((v) => !v)
              if (!showNew && query.trim() && !form.brand) setForm((f) => ({ ...f, brand: query.trim() }))
            }}
          >
            {showNew ? 'Cancel' : "Can't find it? Add a new bottle"}
          </button>

          {showNew && (
            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
              <input className="input" placeholder="Brand (e.g. Cointreau)" value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })} />
              <input className="input" placeholder="Name (e.g. Orange Liqueur)" value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })} />
              <div>
                <input className="input w-full" list="generic-types" placeholder="Generic type (e.g. triple sec)"
                  value={form.generic_type} onChange={(e) => setForm({ ...form, generic_type: e.target.value })} />
                <datalist id="generic-types">
                  {genericTypes.map((t) => <option key={t} value={t.replace(/_/g, ' ')} />)}
                </datalist>
                <p className="text-xs text-gray-500 mt-1">
                  Recipes match on this, so use the standard type (Cointreau → triple sec).
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select className="input" value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value as Category })}>
                  {CATEGORY_ORDER.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
                </select>
                <input className="input" type="number" min="0" max="100" step="0.1" placeholder="ABV %"
                  value={form.abv} onChange={(e) => setForm({ ...form, abv: e.target.value })} />
              </div>
              <button className="btn btn-primary md:col-span-2" disabled={busy || !formValid} onClick={submitNew}>
                Add to my bar
              </button>
            </div>
          )}
        </div>

        {/* Juices & sodas: tap to add or remove, no catalog needed */}
        <div className="card mb-8">
          <p className="font-bold mb-1">Juices, sodas, coffee &amp; tea</p>
          <p className="text-sm text-gray-400 mb-3">
            Tap what you have on hand. A recipe that needs one only counts once you own it. Sugar, lemon and lime are assumed, so you never need to add them.
          </p>
          {([['Sodas', SODA_TYPES], ['Juices', JUICE_TYPES], ['Coffee, tea & cider', BREW_TYPES]] as const).map(([title, types]) => (
            <div key={title} className="mb-3 last:mb-0">
              <p className="text-xs uppercase tracking-wide text-gray-500 mb-2">{title}</p>
              <div className="flex flex-wrap gap-2">
                {types.map((type) => {
                  const owned = items.find(
                    (i) => i.product.generic_type === type || (type === 'club_soda' && i.product.generic_type === 'soda_water')
                  )
                  return (
                    <button
                      key={type}
                      aria-pressed={!!owned}
                      disabled={busy}
                      onClick={() => run(() => (owned ? remove(owned.id) : createAndAdd(mixerProduct(type, ingredientLabel(type)))))}
                      className={`px-3 py-2 rounded text-sm ${owned ? 'neon-chip-on' : 'neon-chip'}`}
                    >
                      {ingredientLabel(type)}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>

        {/* List */}
        {loading ? (
          <p className="text-gray-400">Loading inventory…</p>
        ) : items.length === 0 ? (
          <div className="card text-center">
            <p className="text-gray-400 mb-4">Your bar is empty.</p>
            <button className="btn btn-primary" disabled={busy} onClick={() => run(importStarterBar)}>
              Import the starter bar ({catalog.filter((p) => p.confirmed).length} bottles)
            </button>
            <p className="text-xs text-gray-500 mt-2">
              The owner's current bottles from the shared catalog. You can remove any of them afterwards.
            </p>
          </div>
        ) : (
          groups.map((g) => (
            <section key={g.category} className="mb-8">
              <h2 className="text-lg font-bold neon-text mb-2">{DISPLAY_LABELS[g.category]}</h2>
              <ul className="card divide-y divide-gray-800 !p-0">
                {g.items.map((i) => (
                  <li key={i.id} className="flex items-center justify-between gap-3 px-4 py-3">
                    <div className="min-w-0">
                      <p className="font-medium truncate">
                        {i.product.brand} {i.product.name !== i.product.brand && i.product.name}
                      </p>
                      <p className="text-sm text-gray-400">
                        {i.product.generic_type.replace(/_/g, ' ')}
                        {i.product.abv != null && ` · ${i.product.abv}%`}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        aria-label={`Fill level for ${i.product.brand} ${i.product.name}`}
                        className="input !py-1 text-sm"
                        value={i.fill_level}
                        onChange={(e) => run(() => setFill(i.id, e.target.value as FillLevel))}
                      >
                        {FILL_LEVELS.map((f) => <option key={f} value={f}>{f}</option>)}
                      </select>
                      <button
                        className="btn btn-secondary text-sm"
                        disabled={busy}
                        onClick={() => run(() => remove(i.id))}
                        aria-label={`Remove ${i.product.brand} ${i.product.name}`}
                      >
                        Remove
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
      </div>
    </>
  )
}
