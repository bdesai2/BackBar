import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { usePrefs } from '../hooks/usePrefs'
import { Header } from '../components/Header'

const chip = (on: boolean) =>
  `px-3 py-2 rounded text-sm transition-colors ${on ? 'bg-bar-gold text-bar-dark font-bold' : 'bg-gray-700 hover:bg-gray-600'}`

export function SettingsPage() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const { prefs, error, update } = usePrefs(user?.id ?? null)

  return (
    <>
      <Header />
      <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        <h1 className="text-3xl font-bold">⚙️ Settings</h1>
        {error && <p className="text-red-400 text-sm">{error}</p>}

        <section className="card">
          <h2 className="font-bold mb-3">Diet</h2>
          <div className="flex flex-wrap gap-2">
            {([['no_egg', 'No egg'], ['no_dairy', 'No dairy']] as const).map(([key, label]) => (
              <button key={key} aria-pressed={prefs[key]} onClick={() => update({ [key]: !prefs[key] })} className={chip(prefs[key])}>
                {label}
              </button>
            ))}
          </div>
        </section>

        <section className="card">
          <h2 className="font-bold mb-3">Units</h2>
          <div className="flex gap-2">
            {(['oz', 'ml'] as const).map((u) => (
              <button key={u} aria-pressed={prefs.units === u} onClick={() => update({ units: u })} className={chip(prefs.units === u)}>
                {u}
              </button>
            ))}
          </div>
        </section>

        <section className="card">
          <h2 className="font-bold mb-1">Account</h2>
          <p className="text-sm text-gray-400 mb-3 break-all">{user?.email}</p>
          <button
            className="btn btn-secondary"
            onClick={async () => {
              await signOut()
              navigate('/login')
            }}
          >
            Log out
          </button>
        </section>
      </div>
    </>
  )
}
