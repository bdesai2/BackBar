import { useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useInventory } from '../hooks/useInventory'
import { Header } from '../components/Header'
import { CATEGORY_LABELS, CATEGORY_ORDER, normalizeGenericType, type Category } from '../lib/inventory'
import { matchToCatalog, needsReview, type ScannedBottle } from '../lib/scan'
import { prepareImage, scanBottles } from '../lib/scanApi'

interface Row {
  id: number
  bottle: ScannedBottle
  flagged: boolean // needed review when scanned
  include: boolean
}

type Status = 'idle' | 'scanning' | 'review' | 'saving'

export function ScanPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { items, catalog, addScanned } = useInventory(user?.id ?? null)
  const fileRef = useRef<HTMLInputElement>(null)

  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState<string | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [rows, setRows] = useState<Row[]>([])

  const ownedIds = useMemo(() => new Set(items.map((i) => i.product_id)), [items])
  const genericTypes = useMemo(() => [...new Set(catalog.map((p) => p.generic_type))].sort(), [catalog])

  const update = (id: number, patch: Partial<ScannedBottle>) =>
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, bottle: { ...r.bottle, ...patch } } : r)))
  const setInclude = (id: number, include: boolean) =>
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, include } : r)))

  const matchedFor = (r: Row) => matchToCatalog(r.bottle, catalog)
  const isOwned = (r: Row) => {
    const m = matchedFor(r)
    return !!m && ownedIds.has(m.id)
  }
  const complete = (r: Row) => !!r.bottle.brand.trim() && !!r.bottle.name.trim() && !!r.bottle.generic_type
  const selectable = (r: Row) => complete(r) && !isOwned(r)
  const selected = rows.filter((r) => r.include && selectable(r))

  const onFile = async (file: File | undefined) => {
    if (!file) return
    setError(null)
    setStatus('scanning')
    setRows([])
    setPreview((old) => {
      if (old) URL.revokeObjectURL(old)
      return URL.createObjectURL(file)
    })
    try {
      const image = await prepareImage(file)
      const bottles = await scanBottles(image, genericTypes)
      if (bottles.length === 0) {
        setError('No bottles found in that photo. Try a closer, well-lit shot with labels facing the camera.')
        setStatus('idle')
        return
      }
      setRows(
        bottles.map((bottle, i) => {
          const flagged = needsReview(bottle)
          const owned = (() => {
            const m = matchToCatalog(bottle, catalog)
            return !!m && ownedIds.has(m.id)
          })()
          return { id: i, bottle, flagged, include: !flagged && !owned }
        })
      )
      setStatus('review')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Scan failed')
      setStatus('idle')
    } finally {
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const save = async () => {
    setStatus('saving')
    setError(null)
    const entries = selected.map((r) => {
      const m = matchedFor(r)
      return m
        ? { productId: m.id }
        : {
            newProduct: {
              brand: r.bottle.brand.trim(),
              name: r.bottle.name.trim(),
              generic_type: r.bottle.generic_type,
              category: r.bottle.category,
              abv: r.bottle.abv,
            },
          }
    })
    const msg = await addScanned(entries)
    if (msg) {
      setError(msg)
      setStatus('review')
      return
    }
    navigate('/inventory')
  }

  return (
    <>
      <Header />
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">📸 Scan Bottles</h1>
          <p className="text-gray-400">
            Take or upload a photo of your bottles, then confirm what was found.{' '}
            <Link to="/inventory" className="text-bar-gold hover:underline">Back to inventory</Link>
          </p>
        </div>

        {error && <p className="text-red-400 mb-4">{error}</p>}

        <div className="card mb-8">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            data-testid="photo-input"
            onChange={(e) => onFile(e.target.files?.[0])}
          />
          <button
            className="btn btn-primary"
            disabled={status === 'scanning' || status === 'saving'}
            onClick={() => fileRef.current?.click()}
          >
            {status === 'scanning' ? 'Reading labels…' : rows.length ? 'Scan another photo' : 'Take or choose a photo'}
          </button>
          <p className="text-xs text-gray-500 mt-2">
            Works best with a few bottles at a time, labels facing the camera and good light.
          </p>
          {preview && <img src={preview} alt="Your photo" className="mt-4 max-h-64 rounded-lg border border-gray-800" />}
        </div>

        {rows.length > 0 && (
          <>
            <h2 className="text-lg font-bold mb-1">Found {rows.length} bottle{rows.length !== 1 ? 's' : ''}</h2>
            <p className="text-sm text-gray-400 mb-4">
              Highlighted items weren't read confidently. Check or fix the details, then tick them to include.
            </p>

            <ul className="space-y-3 mb-6">
              {rows.map((r) => {
                const matched = matchedFor(r)
                const owned = isOwned(r)
                return (
                  <li
                    key={r.id}
                    className={`card !p-4 ${r.flagged ? '!border-yellow-600' : ''} ${owned ? 'opacity-60' : ''}`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        className="mt-3 h-5 w-5"
                        aria-label={`Include bottle ${r.id + 1}`}
                        checked={r.include && selectable(r)}
                        disabled={!selectable(r)}
                        onChange={(e) => setInclude(r.id, e.target.checked)}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-2 text-xs">
                          <span className={r.flagged ? 'text-yellow-400' : 'text-green-400'}>
                            {r.flagged ? 'Needs review' : 'Confident'} · {Math.round(r.bottle.confidence * 100)}%
                          </span>
                          {owned && <span className="text-gray-400">Already in your bar</span>}
                          {!owned && matched && <span className="text-gray-400">In catalog: {matched.brand} {matched.name}</span>}
                          {!matched && complete(r) && <span className="text-gray-400">New to the catalog</span>}
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          <input className="input" placeholder="Brand" value={r.bottle.brand}
                            onChange={(e) => update(r.id, { brand: e.target.value })} />
                          <input className="input" placeholder="Name" value={r.bottle.name}
                            onChange={(e) => update(r.id, { name: e.target.value })} />
                          <input className="input" list="scan-types" placeholder="Generic type (e.g. triple sec)"
                            value={r.bottle.generic_type.replace(/_/g, ' ')}
                            onChange={(e) => update(r.id, { generic_type: normalizeGenericType(e.target.value) })} />
                          <div className="grid grid-cols-2 gap-2">
                            <select className="input" value={r.bottle.category}
                              onChange={(e) => update(r.id, { category: e.target.value as Category })}>
                              {CATEGORY_ORDER.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
                            </select>
                            <input className="input" type="number" min="0" max="100" step="0.1" placeholder="ABV %"
                              value={r.bottle.abv ?? ''}
                              onChange={(e) => update(r.id, { abv: e.target.value === '' ? null : Number(e.target.value) })} />
                          </div>
                        </div>
                        {r.bottle.notes && <p className="text-xs text-gray-400 mt-2">Note: {r.bottle.notes}</p>}
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
            <datalist id="scan-types">
              {genericTypes.map((t) => <option key={t} value={t.replace(/_/g, ' ')} />)}
            </datalist>

            <button className="btn btn-primary" disabled={selected.length === 0 || status === 'saving'} onClick={save}>
              {status === 'saving' ? 'Saving…' : `Add ${selected.length} bottle${selected.length !== 1 ? 's' : ''} to my bar`}
            </button>
          </>
        )}
      </div>
    </>
  )
}
