import { useAuth } from '../contexts/AuthContext'
import { Header } from '../components/Header'
import { Link } from 'react-router-dom'

interface Tile {
  to: string
  icon: string
  title: string
  desc: string
  cta: string
  image: string
}

const TILES: Tile[] = [
  { to: '/recipes', icon: '🍸', title: 'Browse Recipes', desc: '115 classics, mocktails & twists', cta: 'View Recipes', image: 'negroni' },
  { to: '/inventory', icon: '📦', title: 'My Inventory', desc: 'Track your bar bottles', cta: 'Manage Inventory', image: 'old-fashioned' },
  { to: '/recipes?status=canMake', icon: '💡', title: 'What Can I Make?', desc: 'Recipes you can make now', cta: 'See What I Can Make', image: 'mojito' },
  { to: '/scan', icon: '📸', title: 'Scan Bottles', desc: 'Add by photo', cta: 'Scan a Photo', image: 'aviation' },
  { to: '/shopping', icon: '🛒', title: 'Shopping List', desc: 'Bottles ranked by value', cta: 'Open Shopping List', image: 'espresso-martini' },
  { to: '/settings', icon: '⚙️', title: 'Settings', desc: 'Preferences & account', cta: 'Open Settings', image: 'manhattan' },
]

export function DashboardPage() {
  const { user } = useAuth()

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,rgba(193,122,43,0.18),transparent_60%),radial-gradient(ellipse_at_bottom_right,rgba(120,20,40,0.25),transparent_55%)]">
      <Header />
      <div className="max-w-6xl mx-auto px-4 py-8 sm:py-12">
        <div className="mb-6 sm:mb-8">
          <h2 className="text-3xl font-bold mb-2">Welcome back!</h2>
          <p className="text-gray-400 break-all">
            Logged in as <span className="text-bar-gold font-medium">{user?.email}</span>
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {TILES.map((t) => (
            <Link
              key={t.title}
              to={t.to}
              data-testid="home-tile"
              className="group relative block h-56 overflow-hidden rounded-2xl border border-white/10 shadow-xl shadow-black/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-bar-gold"
            >
              <div
                aria-hidden
                className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-110"
                style={{ backgroundImage: `url(/img/recipes/${t.image}.jpg)` }}
              />
              <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />

              {/* Glass panel */}
              <div className="absolute inset-x-3 bottom-3 rounded-xl border border-white/20 bg-white/10 p-4 shadow-lg shadow-black/30 backdrop-blur-md backdrop-saturate-150 transition-colors group-hover:bg-white/15 group-hover:border-bar-gold/60">
                <div className="flex items-center gap-3">
                  <span aria-hidden className="text-3xl drop-shadow">{t.icon}</span>
                  <div className="min-w-0">
                    <h3 className="text-lg font-bold leading-tight text-white">{t.title}</h3>
                    <p className="text-sm text-gray-200/90 truncate">{t.desc}</p>
                  </div>
                </div>
                <span className="mt-3 block rounded-lg bg-bar-gold/90 py-2 text-center text-sm font-semibold text-bar-dark group-hover:bg-bar-gold">
                  {t.cta}
                </span>
              </div>
            </Link>
          ))}
        </div>

        <div className="mt-8 sm:mt-12 rounded-xl border border-white/15 bg-white/5 p-5 backdrop-blur-md">
          <p className="text-sm text-gray-200">
            💬 <strong>Get started:</strong> Browse recipes now, or add your bottles to see what you can make.
          </p>
        </div>
      </div>
    </div>
  )
}
