import type { Product } from './matching'

export type Category = Product['category']

export const CATEGORY_LABELS: Record<Category, string> = {
  spirit: 'Spirits',
  liqueur: 'Liqueurs, aperitifs & fortified',
  bitter: 'Bitters',
  syrup: 'Syrups & cordials',
  wine: 'Wine',
  other: 'Other',
}

export const CATEGORY_ORDER: Category[] = ['spirit', 'liqueur', 'bitter', 'syrup', 'wine', 'other']

/** Normalize free text into a generic_type slug: "Triple Sec" -> "triple_sec" */
export function normalizeGenericType(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
}

/** Case/accent-insensitive search over brand, name and generic type. All words must match. */
export function searchProducts(products: Product[], query: string, limit = 8): Product[] {
  const words = normalizeGenericType(query).split('_').filter(Boolean)
  if (words.length === 0) return []

  return products
    .filter((p) => {
      const haystack = normalizeGenericType(`${p.brand} ${p.name} ${p.generic_type}`)
      return words.every((w) => haystack.includes(w))
    })
    .slice(0, limit)
}

/** Group items by product category, in display order, skipping empty groups. */
export function groupByCategory<T extends { product: Product }>(items: T[]): { category: Category; items: T[] }[] {
  return CATEGORY_ORDER.map((category) => ({
    category,
    items: items
      .filter((i) => i.product.category === category)
      .sort((a, b) => `${a.product.brand} ${a.product.name}`.localeCompare(`${b.product.brand} ${b.product.name}`)),
  })).filter((g) => g.items.length > 0)
}
