import { useAuth } from '../contexts/AuthContext'
import { Header } from '../components/Header'
import { Link } from 'react-router-dom'
import type { CSSProperties } from 'react'
import { NeonArt, NEON_MAIN, type NeonKind } from '../components/NeonArt'
import { rgbTriplet } from '../lib/theme'

interface Tile {
  to: string
  icon: string
  title: string
  desc: string
  cta: string
  art: NeonKind
}

const TILES: Tile[] = [
  { to: '/recipes', icon: '🍸', title: 'Browse Recipes', desc: '115 classics, mocktails & twists', cta: 'View Recipes', art: 'recipes' },
  { to: '/inventory', icon: '📦', title: 'My Inventory', desc: 'Track your bar bottles', cta: 'Manage Inventory', art: 'inventory' },
  { to: '/recipes?status=canMake', icon: '💡', title: 'What Can I Make?', desc: 'Recipes you can make now', cta: 'See What I Can Make', art: 'canmake' },
  { to: '/scan', icon: '📸', title: 'Scan Bottles', desc: 'Add by photo', cta: 'Scan a Photo', art: 'scan' },
  { to: '/shopping', icon: '🛒', title: 'Shopping List', desc: 'Bottles ranked by value', cta: 'Open Shopping List', art: 'shopping' },
  { to: '/settings', icon: '⚙️', title: 'Settings', desc: 'Preferences & account', cta: 'Open Settings', art: 'settings' },
]

export function DashboardPage() {
  const { user } = useAuth()

  return (
    <div>
      <Header />
      <div className="max-w-6xl mx-auto px-4 py-8 sm:py-12">
        <div className="mb-6 sm:mb-8">
          <h2 className="text-3xl font-bold mb-2">Welcome back!</h2>
          <p className="text-gray-400 break-all">
            Logged in as <span className="neon-text font-medium">{user?.email}</span>
          </p>
        </div>

        <Link
          to="/tonight"
          data-testid="tonight-banner"
          className="card mb-6 flex items-center gap-4 border border-bar-gold/50 hover:brightness-110"
        >
          <span aria-hidden className="text-4xl">🌙</span>
          <span className="min-w-0">
            <span className="block text-lg font-bold">What should I make tonight?</span>
            <span className="block text-sm text-gray-300">One pick from your bar, tuned to your taste.</span>
          </span>
        </Link>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {TILES.map((t) => (
            <Link
              key={t.title}
              to={t.to}
              data-testid="home-tile"
              style={{ '--neon-rgb': rgbTriplet(NEON_MAIN[t.art]) } as CSSProperties}
              className="group relative block h-64 overflow-hidden rounded-2xl border border-[rgb(var(--neon-rgb)/0.6)] shadow-[0_0_14px_rgb(var(--neon-rgb)/0.35)] transition-shadow hover:shadow-[0_0_26px_rgb(var(--neon-rgb)/0.65)] focus:outline-none focus-visible:ring-2 focus-visible:ring-bar-gold"
            >
              <NeonArt
                kind={t.art}
                className="absolute inset-0 h-full w-full transition-[filter] duration-300 group-hover:brightness-125"
              />

              {/* Glass panel */}
              <div className="absolute inset-x-3 bottom-3 rounded-xl border border-white/20 bg-white/10 p-4 shadow-lg shadow-black/30 backdrop-blur-md backdrop-saturate-150 transition-colors group-hover:bg-white/15 group-hover:border-[rgb(var(--neon-rgb)/0.8)]">
                <div className="flex items-center gap-3">
                  <span aria-hidden className="text-3xl drop-shadow">{t.icon}</span>
                  <div className="min-w-0">
                    <h3 className="text-lg font-bold leading-tight text-white">{t.title}</h3>
                    <p className="text-sm text-gray-200/90 truncate">{t.desc}</p>
                  </div>
                </div>
                <span className="btn-primary mt-3 block text-center text-sm">
                  {t.cta}
                </span>
              </div>
            </Link>
          ))}
        </div>

        <div className="mt-8 sm:mt-12 card">
          <p className="text-sm text-gray-200">
            💬 <strong>Get started:</strong> Browse recipes now, or add your bottles to see what you can make.
          </p>
        </div>
      </div>
    </div>
  )
}
