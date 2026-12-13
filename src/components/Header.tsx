import { useAuth } from '../contexts/AuthContext'
import { Link, useNavigate } from 'react-router-dom'

export function Header() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await signOut()
    navigate('/login')
  }

  return (
    <header className="border-b border-gray-800 bg-gray-900">
      <div className="max-w-6xl mx-auto px-4 py-3 sm:py-4 flex items-center justify-between">
        <h1 className="text-xl sm:text-2xl font-bold">
          <Link to="/dashboard" aria-label="Home Bar, go to home" className="text-bar-gold hover:text-bar-amber transition-colors">
            🍹 Home Bar
          </Link>
        </h1>

        {user && (
          <div className="hidden sm:flex items-center gap-4">
            <span className="text-sm text-gray-400">{user.email}</span>
            <button
              onClick={handleLogout}
              className="btn btn-secondary text-sm"
            >
              Logout
            </button>
          </div>
        )}
      </div>
    </header>
  )
}
