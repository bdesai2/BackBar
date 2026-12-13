import type { Product } from './matching'
import { normalizeGenericType, type Category } from './inventory'

/** Below this confidence a scanned bottle needs the user's eyes before it's saved. */
export const LOW_CONFIDENCE = 0.8

export interface ScannedBottle {
  brand: string
  name: string
  generic_type: string
  category: Category
  abv: number | null
  confidence: number
  notes: string
}

const CATEGORIES: Category[] = ['spirit', 'liqueur', 'bitter', 'syrup', 'wine', 'other']

/** Validate/clean whatever the Edge Function returned. Never trust the shape. */
export function sanitizeScanResult(raw: unknown): ScannedBottle[] {
  const list = (raw as { bottles?: unknown } | null)?.bottles
  if (!Array.isArray(list)) return []

  return list
    .filter((b): b is Record<string, unknown> => typeof b === 'object' && b !== null)
    .map((b) => {
      const abv = typeof b.abv === 'number' && b.abv >= 0 && b.abv <= 100 ? b.abv : null
      const confidence = typeof b.confidence === 'number' ? Math.min(1, Math.max(0, b.confidence)) : 0
      return {
        brand: typeof b.brand === 'string' ? b.brand.trim() : '',
        name: typeof b.name === 'string' ? b.name.trim() : '',
        generic_type: normalizeGenericType(typeof b.generic_type === 'string' ? b.generic_type : ''),
        category: CATEGORIES.includes(b.category as Category) ? (b.category as Category) : 'other',
        abv,
        confidence,
        notes: typeof b.notes === 'string' ? b.notes.trim() : '',
      }
    })
}

/** Needs a human check: unsure, brand unreadable, or no ingredient type. */
export function needsReview(b: ScannedBottle): boolean {
  return b.confidence < LOW_CONFIDENCE || !b.brand || !b.name || !b.generic_type
}

/**
 * Find the catalog product for a scanned bottle (catalog first, so we don't create duplicates).
 * Requires the same brand; the name must match exactly or contain/be contained by the catalog name.
 */
export function matchToCatalog(bottle: ScannedBottle, catalog: Product[]): Product | null {
  const brand = normalizeGenericType(bottle.brand)
  const name = normalizeGenericType(bottle.name)
  if (!brand || !name) return null

  const sameBrand = catalog.filter((p) => normalizeGenericType(p.brand) === brand)
  const exact = sameBrand.find((p) => normalizeGenericType(p.name) === name)
  if (exact) return exact

  return (
    sameBrand.find((p) => {
      const pn = normalizeGenericType(p.name)
      return pn.length > 0 && (pn.includes(name) || name.includes(pn))
    }) ?? null
  )
}
