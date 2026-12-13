/**
 * A readable message for a failed Edge Function call.
 * An HTTP error carries the function's JSON body on `context` (a Response). A network or CORS failure, which is
 * also what an undeployed function looks like, carries something else, so never assume `context` is a Response.
 */
export async function functionErrorMessage(error: unknown, fallback: string): Promise<string> {
  const e = error as { name?: string; message?: string; context?: unknown }
  const ctx = e?.context as { json?: () => Promise<{ error?: string } | null>; status?: number } | undefined
  if (ctx && typeof ctx.json === 'function') {
    const body = await ctx.json().catch(() => null)
    if (body?.error) return body.error
    if (ctx.status === 404) return 'This feature is not available yet. Please try again later.'
  }
  if (e?.name === 'FunctionsFetchError' || e?.name === 'FunctionsRelayError') {
    return 'Could not reach the service. Check your connection and try again.'
  }
  return e?.message || fallback
}
