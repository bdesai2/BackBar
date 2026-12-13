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
    <header className="neon-header backdrop-blur">
      <div className="max-w-6xl mx-auto px-4 py-3 sm:py-4 flex items-center justify-between">
        <h1 className="text-xl sm:text-2xl font-bold">
          <Link to="/dashboard" aria-label="Home Bar, go to home" className="neon-text hover:brightness-125 transition-all">
            🍹 Home Bar
          </Link>
        </h1>

        {user && (
          <div className="hidden sm:flex items-center gap-4">
            <span className="text-sm text-gray-400">{user.email}</span>
            <Link to="/import" className="btn btn-secondary text-sm">📥 Add recipe</Link>
            <Link to="/create" className="btn btn-secondary text-sm">✨ Create recipe</Link>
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
