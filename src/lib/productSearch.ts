import type { Product } from './matching'
import { normalizeGenericType, mixerProduct, type Category } from './inventory'
import { REFERENCE_PRODUCTS, GENERIC_PRODUCTS } from './referenceProducts'
import { SODA_TYPES, JUICE_TYPES, BREW_TYPES } from './ingredients'
import { ingredientLabel } from './units'

export type ResultSource = 'catalog' | 'reference' | 'generic' | 'mixer'

export interface SearchResult {
  key: string
  source: ResultSource
  brand: string
  name: string
  generic_type: string
  category: Category
  abv: number | null
  /** Set when the product is already in the shared catalog (add it by id). */
  product?: Product
}

const SOURCE_BONUS: Record<ResultSource, number> = { catalog: 0.4, reference: 0.3, generic: 0.2, mixer: 0.2 }

/** Words people search by that do not appear in the type's own name. */
const WHISKY = ['whisky', 'whiskey']
const KEYWORDS: Record<string, string[]> = {
  blended_scotch: WHISKY, single_malt_scotch: WHISKY, blended_malt_scotch: WHISKY, japanese_whisky: ['whiskey'],
  bourbon: WHISKY, rye_whiskey: ['whisky'], irish_whiskey: ['whisky'], canadian_whisky: ['whiskey', 'rye'],
  tennessee_whiskey: ['whisky', 'bourbon'], flavored_whiskey: ['whisky'], cognac: ['brandy'], brandy: ['cognac'],
  triple_sec: ['orange', 'curacao', 'liqueur', 'cointreau'], grand_marnier: ['orange', 'curacao'],
  sparkling_wine: ['champagne', 'prosecco', 'cava', 'bubbly'], dry_vermouth: ['white'], sweet_vermouth: ['red', 'rosso'],
  coffee_liqueur: ['kahlua', 'coffee'], club_soda: ['seltzer', 'sparkling', 'water'], tonic_water: ['tonic'],
  rhum_agricole: ['rum', 'rhum', 'agricole'], suze: ['gentian'], chocolate_bitters: ['cacao', 'chocolate'],
  cachaca: ['cachaça'], agave_nectar: ['agave', 'syrup'], simple_syrup: ['sugar'], hot_apple_cider: ['cider'], tea: ['tea'],
}

const tokens = (s: string) => normalizeGenericType(s).split('_').filter(Boolean)

/** Edit distance where swapping two neighbouring letters counts as one edit (optimal string alignment). */
function distance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1)
    }
  }
  return d[a.length][b.length]
}

/** How well one query word matches a set of haystack tokens (0 = not at all). */
function wordScore(word: string, hay: string[]): number {
  let best = 0
  for (const t of hay) {
    if (t === word) return 4
    if (word.length >= 2 && t.startsWith(word)) best = Math.max(best, 3)
    else if (word.length >= 3 && t.includes(word)) best = Math.max(best, 2)
    else if (word.length >= 4) {
      const max = word.length >= 8 ? 2 : 1
      if (distance(word, t.slice(0, word.length + 1), max) <= max || distance(word, t, max) <= max) best = Math.max(best, 1.5)
    }
  }
  return best
}

function candidates(catalog: Product[]): SearchResult[] {
  const seen = new Set<string>()
  const id = (brand: string, name: string) => `${normalizeGenericType(brand)}|${normalizeGenericType(name)}`
  const out: SearchResult[] = []

  for (const p of catalog) {
    seen.add(id(p.brand, p.name))
    out.push({
      key: `c:${p.id}`, source: 'catalog', brand: p.brand, name: p.name, generic_type: p.generic_type,
      category: p.category, abv: p.abv, product: p,
    })
  }
  const add = (r: Omit<SearchResult, 'key'>) => {
    const k = id(r.brand, r.name)
    if (seen.has(k)) return
    seen.add(k)
    out.push({ ...r, key: `${r.source}:${k}` })
  }

  for (const [brand, name, generic_type, category, abv] of REFERENCE_PRODUCTS) {
    add({ source: 'reference', brand, name, generic_type, category, abv })
  }
  for (const [generic_type, label, category, abv] of GENERIC_PRODUCTS) {
    add({ source: 'generic', brand: 'Generic', name: label, generic_type, category, abv })
  }
  for (const type of [...SODA_TYPES, ...JUICE_TYPES, ...BREW_TYPES]) {
    const m = mixerProduct(type, ingredientLabel(type))
    add({ source: 'mixer', brand: m.brand, name: m.name, generic_type: m.generic_type, category: m.category, abv: m.abv })
  }
  return out
}

/**
 * Search everything a user might want to add: the shared catalog, a built-in list of popular bottles,
 * generic types ("tequila") and juices/sodas/coffee. Words match as prefixes, substrings or with a
 * typo, in any order, and every word must match. Best matches first.
 */
export function searchEverything(catalog: Product[], query: string, ownedProductIds: ReadonlySet<string>, limit = 10): SearchResult[] {
  const words = tokens(query)
  if (words.length === 0) return []
  const joined = words.join('_')

  const scored: { r: SearchResult; score: number }[] = []
  for (const r of candidates(catalog)) {
    if (r.product && ownedProductIds.has(r.product.id)) continue
    const hay = [...tokens(r.brand), ...tokens(r.name), ...tokens(r.generic_type), ...(KEYWORDS[r.generic_type] ?? []).flatMap(tokens), ...tokens(r.category)]
    let score = 0
    let ok = true
    for (const w of words) {
      const s = wordScore(w, hay)
      if (s === 0) { ok = false; break }
      score += s
    }
    if (!ok) continue
    const full = normalizeGenericType(`${r.brand} ${r.name}`)
    if (full.startsWith(joined) || normalizeGenericType(r.name).startsWith(joined)) score += 3
    if (r.generic_type === joined) score += 3
    scored.push({ r, score: score + SOURCE_BONUS[r.source] })
  }

  return scored
    .sort((a, b) => b.score - a.score || `${a.r.brand} ${a.r.name}`.localeCompare(`${b.r.brand} ${b.r.name}`))
    .slice(0, limit)
    .map((s) => s.r)
}
