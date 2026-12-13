import { supabase } from './supabase'
import { functionErrorMessage } from './functionError'
import {
  checkResult, ingredientRows, recipeRow, specHash, stapleTypes,
  IMPORTED_LIMITS, sanitizeDrink,
  type DrinkResult, type GeneratedDrink, type ImportMeta, type Mood,
} from './customDrink'
import type { DietPrefs } from './ingredients'
import { isAlcoholic } from './nutrition'

/** Ask the create-drink Edge Function for a drink, then check it against the inventory. Throws a user-facing Error. */
export async function createDrink(args: {
  ownedBottleTypes: string[]
  knownTypes: string[]
  avoidNames: string[]
  mood: Mood
  diet: DietPrefs
}): Promise<DrinkResult> {
  const alcoholFree = args.mood.strength === 'none'
  // A mocktail is built only from what has no alcohol, and a base spirit makes no sense.
  const owned = alcoholFree ? args.ownedBottleTypes.filter((t) => !isAlcoholic(t)) : args.ownedBottleTypes
  const mood = alcoholFree ? { ...args.mood, base: null } : args.mood
  const { data, error } = await supabase.functions.invoke('create-drink', {
    body: {
      owned_types: owned,
      staple_types: stapleTypes(args.diet),
      known_types: alcoholFree ? args.knownTypes.filter((t) => !isAlcoholic(t)) : args.knownTypes,
      mood,
      diet: args.diet,
      avoid_names: args.avoidNames,
    },
  })
  if (error) throw new Error(await functionErrorMessage(error, 'Could not create a drink'))
  return checkResult(data, owned, args.diet, alcoholFree)
}

/**
 * Turn a recipe link or a typed description into a drink. The result is not checked against the inventory,
 * since the user may not own everything in it. Throws a user-facing Error.
 */
export async function importDrink(args: { url?: string; text?: string; knownTypes: string[] }): Promise<GeneratedDrink> {
  const { data, error } = await supabase.functions.invoke('import-recipe', {
    body: { url: args.url, text: args.text, known_types: args.knownTypes },
  })
  if (error) throw new Error(await functionErrorMessage(error, 'Could not import that recipe'))
  const drink = sanitizeDrink((data as { drink?: unknown } | null)?.drink, IMPORTED_LIMITS)
  if (!drink) throw new Error('We could not turn that into a recipe. Try adding the ingredients and amounts.')
  return drink
}

/** Save a generated or imported drink as one of the user's private custom recipes. Returns the new recipe's id. */
export async function saveDrink(userId: string, drink: GeneratedDrink, mood: Mood, imported?: ImportMeta): Promise<string> {
  const hash = await specHash(userId, drink)
  const { data, error } = await supabase.from('recipes').insert(recipeRow(userId, drink, hash, mood, imported)).select('id').single()
  if (error) {
    if (error.code === '23505') throw new Error('You already saved this drink.')
    throw new Error(error.message)
  }
  const { error: ingError } = await supabase.from('recipe_ingredients').insert(ingredientRows(data.id, drink))
  if (ingError) {
    await supabase.from('recipes').delete().eq('id', data.id)
    throw new Error(ingError.message)
  }
  return data.id
}
