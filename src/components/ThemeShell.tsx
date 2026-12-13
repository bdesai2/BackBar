import type { CSSProperties, ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { rgbTriplet, themeFor } from '../lib/theme'

/** Sets the neon colours for the current page and draws the lit brick-wall backdrop behind it. */
export function ThemeShell({ children }: { children: ReactNode }) {
  const { pathname, search } = useLocation()
  const theme = themeFor(pathname, search)
  const vars = { '--neon-rgb': rgbTriplet(theme.main), '--neon2-rgb': rgbTriplet(theme.second) } as CSSProperties

  return (
    <div style={vars} className="relative isolate min-h-screen">
      <div aria-hidden className="neon-backdrop fixed inset-0 -z-10" />
      {children}
    </div>
  )
}
