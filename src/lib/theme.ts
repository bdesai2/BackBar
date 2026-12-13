export interface NeonTheme {
  /** Main sign colour for the page (hex). */
  main: string
  /** Secondary colour used for the lower-right glow and secondary buttons. */
  second: string
}

const PINK = '#ff4fa3'
const CYAN = '#22d3ee'

/** Each area of the app lights the room in the colour of its neon sign on the home page. */
export function themeFor(pathname: string, search = ''): NeonTheme {
  if (pathname.startsWith('/recipes')) {
    return search.includes('status=canMake') ? { main: '#ffb02e', second: '#4ade80' } : { main: CYAN, second: PINK }
  }
  if (pathname.startsWith('/create') || pathname.startsWith('/import')) return { main: '#c084fc', second: CYAN }
  if (pathname.startsWith('/inventory')) return { main: '#ffe45c', second: '#ff5a36' }
  if (pathname.startsWith('/scan')) return { main: PINK, second: CYAN }
  if (pathname.startsWith('/shopping')) return { main: '#a3e635', second: PINK }
  if (pathname.startsWith('/settings')) return { main: '#a78bfa', second: PINK }
  if (pathname.startsWith('/dashboard')) return { main: '#ffb02e', second: PINK }
  return { main: PINK, second: CYAN } // login, signup, callbacks
}

/** '#22d3ee' -> '34 211 238' (for use as rgb(var(--x) / alpha)). */
export function rgbTriplet(hex: string): string {
  const n = parseInt(hex.replace('#', ''), 16)
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`
}
