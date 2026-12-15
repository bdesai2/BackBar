export type UnitSystem = 'oz' | 'ml'

const OZ_TO_ML = 29.5735
const FRACTIONS: Record<number, string> = { 1: '⅛', 2: '¼', 3: '⅜', 4: '½', 5: '⅝', 6: '¾', 7: '⅞' }

/** 1.5 -> "1½", 0.75 -> "¾", 2 -> "2". Rounds to the nearest eighth. */
export function formatFraction(value: number): string {
  const eighths = Math.round(value * 8)
  if (eighths <= 0) return '0'
  const whole = Math.floor(eighths / 8)
  const rem = eighths % 8
  const frac = rem === 0 ? '' : FRACTIONS[rem]
  return `${whole === 0 ? '' : whole}${frac}`
}

/** Millilitres rounded to a bartender-friendly step (2.5 ml, or 5 ml once past 100 ml). */
function roundMl(ml: number): string {
  const step = ml >= 100 ? 5 : 2.5
  const rounded = Math.round(ml / step) * step
  return String(Number(rounded.toFixed(1)))
}

const COUNT_UNITS: Record<string, [string, string]> = {
  dash: ['dash', 'dashes'],
  drop: ['drop', 'drops'],
  tsp: ['tsp', 'tsp'],
  tbsp: ['tbsp', 'tbsp'],
  barspoon: ['bar spoon', 'bar spoons'],
  bottle: ['bottle', 'bottles'],
  ea: ['', ''],
}

/**
 * Human display for one ingredient amount, scaled and shown in the user's unit system.
 * Liquid volumes (oz) convert between oz and ml; counted units (dash, tsp, ...) never convert.
 */
export function formatAmount(amount: number | null, unit: string, system: UnitSystem, scale = 1): string {
  if (unit === 'top') return 'Top up'
  if (amount === null || !Number.isFinite(amount)) return 'To taste'
  const value = amount * scale

  if (unit === 'oz') {
    return system === 'ml' ? `${roundMl(value * OZ_TO_ML)} ml` : `${formatFraction(value)} oz`
  }
  if (unit === 'ml') {
    return system === 'oz' ? `${formatFraction(value / OZ_TO_ML)} oz` : `${roundMl(value)} ml`
  }

  const [one, many] = COUNT_UNITS[unit] ?? [unit, unit]
  const qty = formatFraction(value)
  const label = value > 1 ? many : one
  return `${qty}${label ? ` ${label}` : ''}`
}

const LABELS: Record<string, string> = {
  angostura_aromatic: 'Angostura bitters',
  angostura_orange: 'Orange bitters',
  peychauds_bitters: "Peychaud's bitters",
  bourbon_or_rye: 'Bourbon or rye',
  cognac_or_brandy: 'Cognac or brandy',
  creme_de_cacao: 'Crème de cacao',
  white_creme_de_cacao: 'White crème de cacao',
  creme_de_menthe: 'Crème de menthe',
  creme_de_cassis: 'Crème de cassis',
  creme_de_mure: 'Crème de mûre',
  creme_de_violette: 'Crème de violette',
  benedictine: 'Bénédictine',
  club_soda: 'Soda water',
  hot_black_coffee: 'Brewed coffee',
  hot_apple_cider: 'Apple cider',
  scotch_whisky: 'Scotch whisky',
  sparkling_wine: 'Sparkling wine',
  suze: 'Suze',
  rhum_agricole: 'Rhum agricole',
}

/** "bourbon_or_rye" -> "Bourbon or rye" */
export function ingredientLabel(genericType: string): string {
  if (LABELS[genericType]) return LABELS[genericType]
  const text = genericType.replace(/_/g, ' ')
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/**
 * Image URL for a recipe. Early seeds stored paths like "docs/prototype/img/godfather.jpg" that
 * never existed on the site; the same files now live in /img/recipes/.
 */
export function recipeImageUrl(path: string | null | undefined): string | null {
  if (!path || path.startsWith('private:')) return null
  if (/^(https?:)?\/\//.test(path) || path.startsWith('/')) return path
  const file = path.split('/').pop()
  return file ? `/img/recipes/${file}` : null
}
