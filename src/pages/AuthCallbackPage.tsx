import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

export function AuthCallbackPage() {
  const [error, setError] = useState<string | null>(null)
  const { user, loading } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    // Check if user is authenticated
    if (!loading) {
      if (user) {
        // User is authenticated, redirect to dashboard
        navigate('/dashboard', { replace: true })
      } else {
        // No user, something went wrong
        setError('Authentication failed. Please try again.')
        setTimeout(() => navigate('/login', { replace: true }), 2000)
      }
    }
  }, [user, loading, navigate])

  if (error) {
    return (
      <div className="min-h-screen bg-bar-dark flex items-center justify-center px-4">
        <div className="text-center">
          <p className="text-red-400 mb-4">{error}</p>
          <p className="text-gray-400">Redirecting to login...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-bar-dark flex items-center justify-center px-4">
      <div className="text-center">
        <div className="inline-block animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-bar-gold mb-4"></div>
        <p className="text-gray-400">Signing you in...</p>
      </div>
    </div>
  )
}
