/** Flavor profiles, colours and countries used by the recipe filters. */

export const FLAVORS = [
  'citrus', 'fruity', 'tropical', 'sweet', 'bitter', 'herbal', 'floral',
  'smoky', 'spicy', 'creamy', 'nutty', 'coffee', 'savory', 'boozy', 'refreshing',
] as const

export type Flavor = (typeof FLAVORS)[number]

/** Drink colours with a swatch for the filter chip. */
export const COLORS: { id: string; label: string; swatch: string }[] = [
  { id: 'clear', label: 'Clear', swatch: '#dbeafe' },
  { id: 'white', label: 'White', swatch: '#f5f5f4' },
  { id: 'yellow', label: 'Yellow', swatch: '#fde047' },
  { id: 'orange', label: 'Orange', swatch: '#fb923c' },
  { id: 'amber', label: 'Amber', swatch: '#d97706' },
  { id: 'brown', label: 'Brown', swatch: '#78350f' },
  { id: 'red', label: 'Red', swatch: '#dc2626' },
  { id: 'pink', label: 'Pink', swatch: '#f472b6' },
  { id: 'purple', label: 'Purple', swatch: '#9333ea' },
  { id: 'green', label: 'Green', swatch: '#22c55e' },
]

export function flavorLabel(f: string): string {
  return f.charAt(0).toUpperCase() + f.slice(1)
}

export interface TagFilters {
  flavors: string[]
  colors: string[]
  countries: string[]
}

export const NO_TAG_FILTERS: TagFilters = { flavors: [], colors: [], countries: [] }

interface Tagged {
  flavors?: string[] | null
  color?: string | null
  origin_country?: string | null
}

/** Empty list = no filter. Flavors match any selected flavor; colour and country match any selected value. */
export function matchesTags(recipe: Tagged, f: TagFilters): boolean {
  if (f.flavors.length > 0 && !f.flavors.some((x) => recipe.flavors?.includes(x))) return false
  if (f.colors.length > 0 && !(recipe.color && f.colors.includes(recipe.color))) return false
  if (f.countries.length > 0 && !(recipe.origin_country && f.countries.includes(recipe.origin_country))) return false
  return true
}

/** Countries that appear on at least one recipe, sorted by name. */
export function countriesIn(recipes: Tagged[]): string[] {
  return [...new Set(recipes.map((r) => r.origin_country).filter((c): c is string => !!c))].sort()
}
