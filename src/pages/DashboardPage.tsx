import { useAuth } from '../contexts/AuthContext'
import { Header } from '../components/Header'
import { Link } from 'react-router-dom'

export function DashboardPage() {
  const { user } = useAuth()

  return (
    <>
      <Header />
      <div className="max-w-6xl mx-auto px-4 py-12">
        <div className="mb-8">
          <h2 className="text-3xl font-bold mb-2">Welcome back!</h2>
          <p className="text-gray-400">
            Logged in as <span className="text-bar-gold font-medium">{user?.email}</span>
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Link to="/recipes" className="card hover:border-bar-gold transition-colors cursor-pointer">
            <div className="text-3xl mb-2">🍸</div>
            <h3 className="text-xl font-bold mb-2">Browse Recipes</h3>
            <p className="text-gray-400 text-sm mb-4">15 cocktails, mocktails & twists</p>
            <button className="btn btn-primary text-sm w-full">View Recipes</button>
          </Link>

          <div className="card hover:border-bar-gold transition-colors cursor-pointer">
            <div className="text-3xl mb-2">📦</div>
            <h3 className="text-xl font-bold mb-2">My Inventory</h3>
            <p className="text-gray-400 text-sm mb-4">Track your bar bottles</p>
            <button className="btn btn-primary text-sm" disabled>
              Coming Soon
            </button>
          </div>

          <div className="card hover:border-bar-gold transition-colors cursor-pointer">
            <div className="text-3xl mb-2">💡</div>
            <h3 className="text-xl font-bold mb-2">What Can I Make?</h3>
            <p className="text-gray-400 text-sm mb-4">Recipes you can make now</p>
            <button className="btn btn-primary text-sm" disabled>
              Coming Soon
            </button>
          </div>

          <div className="card hover:border-bar-gold transition-colors cursor-pointer">
            <div className="text-3xl mb-2">🛒</div>
            <h3 className="text-xl font-bold mb-2">Shopping List</h3>
            <p className="text-gray-400 text-sm mb-4">Bottles ranked by value</p>
            <button className="btn btn-primary text-sm" disabled>
              Coming Soon
            </button>
          </div>

          <div className="card hover:border-bar-gold transition-colors cursor-pointer">
            <div className="text-3xl mb-2">📸</div>
            <h3 className="text-xl font-bold mb-2">Scan Bottles</h3>
            <p className="text-gray-400 text-sm mb-4">Add by photo</p>
            <button className="btn btn-primary text-sm" disabled>
              Coming Soon
            </button>
          </div>

          <div className="card hover:border-bar-gold transition-colors cursor-pointer">
            <div className="text-3xl mb-2">⚙️</div>
            <h3 className="text-xl font-bold mb-2">Settings</h3>
            <p className="text-gray-400 text-sm mb-4">Preferences & account</p>
            <button className="btn btn-primary text-sm" disabled>
              Coming Soon
            </button>
          </div>
        </div>

        <div className="mt-12 p-6 bg-blue-900/20 border border-blue-800 rounded-lg">
          <p className="text-sm text-blue-200">
            💬 <strong>Get started:</strong> Browse recipes now, or add your bottles to see what you can make.
          </p>
        </div>
      </div>
    </>
  )
}
