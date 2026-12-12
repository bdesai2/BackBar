import { supabase } from './supabase'
import { sanitizeScanResult, type ScannedBottle } from './scan'

const MAX_DIMENSION = 1568 // larger images gain nothing for label reading and cost more

/** Downscale and re-encode a photo as JPEG so uploads stay small. Returns base64 without the data: prefix. */
export async function prepareImage(file: File): Promise<{ data: string; mediaType: 'image/jpeg' }> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, MAX_DIMENSION / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()

  const dataUrl = canvas.toDataURL('image/jpeg', 0.85)
  return { data: dataUrl.slice(dataUrl.indexOf(',') + 1), mediaType: 'image/jpeg' }
}

/** Send a prepared photo to the scan-bottles Edge Function. Throws Error with a user-facing message. */
export async function scanBottles(
  image: { data: string; mediaType: string },
  knownTypes: string[]
): Promise<ScannedBottle[]> {
  const { data, error } = await supabase.functions.invoke('scan-bottles', {
    body: { image: image.data, media_type: image.mediaType, known_types: knownTypes },
  })

  if (error) {
    // FunctionsHttpError carries the function's JSON error body on `context`
    const ctx = (error as { context?: Response }).context
    const body = ctx ? await ctx.json().catch(() => null) : null
    throw new Error(body?.error ?? error.message ?? 'Scan failed')
  }
  return sanitizeScanResult(data)
}
