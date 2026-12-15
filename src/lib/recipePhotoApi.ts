import { supabase } from './supabase'
import { functionErrorMessage } from './functionError'

export const PRIVATE_PREFIX = 'private:'
export const isPrivatePhoto = (path: string | null | undefined): path is string => !!path && path.startsWith(PRIVATE_PREFIX)

/** Ask the server to make a photo for one of the user's own custom recipes. Returns the new image_path. */
export async function requestPhoto(recipeId: string): Promise<string> {
  const { data, error } = await supabase.functions.invoke('generate-photo', { body: { recipe_id: recipeId } })
  if (error) throw new Error(await functionErrorMessage(error, 'Could not make a photo'))
  const path = (data as { image_path?: unknown } | null)?.image_path
  if (typeof path !== 'string') throw new Error('No photo came back.')
  return path
}

/** A short-lived link to a private photo; only the owner can create one. */
export async function signedPhotoUrl(path: string): Promise<string | null> {
  const { data, error } = await supabase.storage.from('recipe-photos').createSignedUrl(path.slice(PRIVATE_PREFIX.length), 3600)
  return error ? null : data.signedUrl
}
