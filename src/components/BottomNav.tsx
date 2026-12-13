import { Link, useLocation } from 'react-router-dom'

interface Tab {
  to: string
  path: string
  /** When set, the tab is active only if the query string includes this. */
  query?: string
  label: string
  icon: string
}

export const TABS: Tab[] = [
  { to: '/recipes', path: '/recipes', label: 'Recipes', icon: '🍸' },
  { to: '/inventory', path: '/inventory', label: 'Inventory', icon: '📦' },
  { to: '/recipes?status=canMake', path: '/recipes', query: 'status=canMake', label: 'Can make', icon: '💡' },
  { to: '/scan', path: '/scan', label: 'Scan', icon: '📸' },
  { to: '/shopping', path: '/shopping', label: 'Shopping', icon: '🛒' },
  { to: '/settings', path: '/settings', label: 'Settings', icon: '⚙️' },
]

export function isTabActive(tab: Tab, pathname: string, search: string): boolean {
  if (pathname !== tab.path) return false
  const hasQuery = tab.query ? search.includes(tab.query) : false
  // "Recipes" is active only when "Can make" is not.
  return tab.query ? hasQuery : !search.includes('status=canMake')
}

export function BottomNav() {
  const { pathname, search } = useLocation()

  return (
    <nav
      aria-label="Main"
      className="fixed bottom-0 inset-x-0 z-40 neon-footer backdrop-blur"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <ul className="max-w-3xl mx-auto grid grid-cols-6">
        {TABS.map((tab) => {
          const active = isTabActive(tab, pathname, search)
          return (
            <li key={tab.label}>
              <Link
                to={tab.to}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-col items-center justify-center gap-0.5 min-h-[56px] px-1 text-[11px] leading-tight transition-colors ${
                  active ? 'neon-text font-semibold' : 'text-gray-400 hover:text-gray-200'
                }`}
              >
                <span aria-hidden className="text-xl leading-none" style={active ? { filter: 'drop-shadow(0 0 6px rgb(var(--neon-rgb)))' } : undefined}>{tab.icon}</span>
                <span className="truncate max-w-full">{tab.label}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
