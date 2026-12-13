import { describe, it, expect } from 'vitest'
import { functionErrorMessage } from './functionError'

describe('functionErrorMessage', () => {
  it("uses the function's own error message from an HTTP response", async () => {
    const error = { name: 'FunctionsHttpError', message: 'Edge Function returned a non-2xx status code', context: new Response(JSON.stringify({ error: 'Scan is busy.' }), { status: 429 }) }
    expect(await functionErrorMessage(error, 'x')).toBe('Scan is busy.')
  })
  it('does not crash when context is not a Response (network failure, undeployed function)', async () => {
    const error = { name: 'FunctionsFetchError', message: 'Failed to send a request to the Edge Function', context: new TypeError('Failed to fetch') }
    expect(await functionErrorMessage(error, 'x')).toMatch(/could not reach the service/i)
  })
  it('says the feature is unavailable on a 404 with no body', async () => {
    const error = { name: 'FunctionsHttpError', message: 'm', context: new Response('not found', { status: 404 }) }
    expect(await functionErrorMessage(error, 'x')).toMatch(/not available yet/i)
  })
  it('falls back to the error message, then the default', async () => {
    expect(await functionErrorMessage({ message: 'boom' }, 'x')).toBe('boom')
    expect(await functionErrorMessage({}, 'fallback')).toBe('fallback')
  })
})
