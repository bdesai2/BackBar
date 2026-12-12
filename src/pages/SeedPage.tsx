import { useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useNavigate } from 'react-router-dom'
import { Header } from '../components/Header'
import { seedUserInventory, createUserPrefs } from '../lib/seed'

export function SeedPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [status, setStatus] = useState<{
    type: 'idle' | 'success' | 'error'
    message: string
    details?: Record<string, number>
  }>({ type: 'idle', message: '' })

  const handleSeedInventory = async () => {
    if (!user) return
    setLoading(true)
    setStatus({ type: 'idle', message: 'Seeding your inventory...' })

    try {
      const invResult = await seedUserInventory(user.id)
      await createUserPrefs(user.id)
      setStatus({
        type: 'success',
        message: '✓ Inventory and preferences seeded!',
        details: { ...invResult, prefsCreated: 1 },
      })

      // Redirect to dashboard after 2 seconds
      setTimeout(() => navigate('/dashboard'), 2000)
    } catch (err) {
      setStatus({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to seed inventory',
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <Header />
      <div className="max-w-2xl mx-auto px-4 py-12">
        <div className="mb-8">
          <h2 className="text-3xl font-bold mb-2">Initial Setup</h2>
          <p className="text-gray-400">
            Seed your personal inventory to get started.
          </p>
        </div>

        <div className="space-y-6">
          {/* Inventory Card */}
          <div className="card">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-xl font-bold mb-1">Seed Your Inventory</h3>
                <p className="text-gray-400 text-sm">
                  Add your 23 bottles from your current bar collection
                </p>
              </div>
              <div className="text-3xl">📦</div>
            </div>

            <button
              onClick={handleSeedInventory}
              disabled={loading}
              className="btn btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Seeding...' : 'Seed My Inventory'}
            </button>
          </div>

          {/* Status Messages */}
          {status.type !== 'idle' && (
            <div
              className={`rounded-lg p-4 border ${
                status.type === 'success'
                  ? 'bg-green-900/20 border-green-700 text-green-200'
                  : 'bg-red-900/20 border-red-700 text-red-200'
              }`}
            >
              <p className="font-medium mb-2">{status.message}</p>
              {status.details && (
                <div className="text-sm space-y-1">
                  {Object.entries(status.details).map(([key, value]) => (
                    <p key={key} className="opacity-75">
                      {key}: {value}
                    </p>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Info Box */}
          <div className="p-4 bg-blue-900/20 border border-blue-800 rounded-lg text-sm text-blue-200">
            <p className="mb-2">
              <strong>What happens:</strong>
            </p>
            <ul className="list-disc list-inside space-y-1">
              <li>Inventory: Your 23 bottles linked to the master product catalog</li>
              <li>Preferences: Set to no egg/dairy, units in oz</li>
              <li>Recipes: 15 drinks already available to browse</li>
            </ul>
          </div>

          {/* Features List */}
          <div className="p-4 bg-amber-900/20 border border-amber-800 rounded-lg text-sm text-amber-200">
            <p className="mb-2">
              <strong>After setup, you can:</strong>
            </p>
            <ul className="list-disc list-inside space-y-1">
              <li>View your inventory in the Inventory section</li>
              <li>See which recipes you can make now</li>
              <li>Get shopping suggestions for new drinks</li>
              <li>Browse all 15 available recipes</li>
            </ul>
          </div>
        </div>
      </div>
    </>
  )
}
