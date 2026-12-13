import { supabase } from './supabase'
import {
  checkResult, ingredientRows, recipeRow, specHash, stapleTypes,
  type DrinkResult, type GeneratedDrink, type Mood,
} from './customDrink'
import type { DietPrefs } from './ingredients'

/** Ask the create-drink Edge Function for a drink, then check it against the inventory. Throws a user-facing Error. */
export async function createDrink(args: {
  ownedBottleTypes: string[]
  knownTypes: string[]
  avoidNames: string[]
  mood: Mood
  diet: DietPrefs
}): Promise<DrinkResult> {
  const { data, error } = await supabase.functions.invoke('create-drink', {
    body: {
      owned_types: args.ownedBottleTypes,
      staple_types: stapleTypes(args.diet),
      known_types: args.knownTypes,
      mood: args.mood,
      diet: args.diet,
      avoid_names: args.avoidNames,
    },
  })
  if (error) {
    const ctx = (error as { context?: Response }).context
    const body = ctx ? await ctx.json().catch(() => null) : null
    throw new Error(body?.error ?? error.message ?? 'Could not create a drink')
  }
  return checkResult(data, args.ownedBottleTypes, args.diet)
}

/** Save a generated drink as one of the user's private custom recipes. */
export async function saveDrink(userId: string, drink: GeneratedDrink, mood: Mood): Promise<void> {
  const hash = await specHash(userId, drink)
  const { data, error } = await supabase.from('recipes').insert(recipeRow(userId, drink, hash, mood)).select('id').single()
  if (error) {
    if (error.code === '23505') throw new Error('You already saved this drink.')
    throw new Error(error.message)
  }
  const { error: ingError } = await supabase.from('recipe_ingredients').insert(ingredientRows(data.id, drink))
  if (ingError) {
    await supabase.from('recipes').delete().eq('id', data.id)
    throw new Error(ingError.message)
  }
}
