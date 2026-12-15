// Pure helpers for generate-photo, kept free of Deno APIs so Vitest can import them.

export const DAILY_LIMIT = 15

const GLASS_TEXT: Record<string, string> = {
  coupe: 'a chilled coupe glass',
  rocks: 'a heavy cut-crystal rocks glass with ice',
  highball: 'a tall highball glass with ice',
  collins: 'a tall slim collins glass with ice',
  martini: 'a chilled martini glass',
  flute: 'a tall champagne flute',
  wine: 'a large stemmed wine glass',
  mug: 'a clear glass toddy mug with a handle',
  tiki: 'a footed tiki glass with crushed ice',
  hurricane: 'a tall hurricane glass with crushed ice',
  shot: 'a small shot glass',
}

const COLOR_TEXT: Record<string, string> = {
  clear: 'clear pale',
  white: 'creamy white',
  yellow: 'golden yellow',
  orange: 'bright orange',
  amber: 'warm amber',
  brown: 'deep brown',
  red: 'ruby red',
  pink: 'blush pink',
  purple: 'deep purple',
  green: 'vivid green',
}

/** Keep only letters, digits and a few harmless marks, so recipe text cannot steer the image prompt. */
export function safeText(value: unknown, max: number): string {
  if (typeof value !== 'string') return ''
  return value.replace(/[^\p{L}\p{N} '&.,\-]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, max)
}

export interface PhotoRecipe {
  name: string
  glass: string | null
  garnish: string | null
  color: string | null
}

/** The same look as the app's other drink photos. */
export function photoPrompt(r: PhotoRecipe): string {
  const name = safeText(r.name, 60) || 'cocktail'
  const glass = GLASS_TEXT[r.glass ?? ''] ?? 'an elegant cocktail glass'
  const color = COLOR_TEXT[r.color ?? ''] ?? 'beautiful'
  const garnish = safeText(r.garnish, 100)
  const look = `${color} drink${garnish && garnish.toLowerCase() !== 'none' ? ` garnished with ${garnish.replace(/\.$/, '').toLowerCase()}` : ', no garnish'}`
  return (
    `Professional cocktail photograph of a ${name}: ${glass} holding a ${look}. ` +
    'Dark veined black marble bar top, warm golden side light, deep wine-red velvet background softly out of focus, ' +
    'shallow depth of field, moody upscale bar. Glass placed right of centre, landscape 4:3. ' +
    'No text, no labels, no bottles, no people.'
  )
}

export const photoPath = (userId: string, recipeId: string) => `${userId}/${recipeId}.jpg`
export const PRIVATE_PREFIX = 'private:'
