import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'

/** Pages that already are the add/create flow, where the button would only be in the way. */
export const QUICK_ADD_HIDDEN_ON = ['/create', '/import']

const ITEMS = [
  { to: '/import', icon: '📥', label: 'Add a recipe', hint: 'From a link or a description' },
  { to: '/create', icon: '✨', label: 'Create a drink', hint: 'Invent one from your bottles' },
]

/** Phone-only floating "+" above the bottom bar. The desktop header has these as buttons. */
export function QuickAdd() {
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)

  // Close on navigation, Escape, or a tap outside.
  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    const onTap = (e: MouseEvent | TouchEvent) => root.current && !root.current.contains(e.target as Node) && setOpen(false)
    document.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onTap)
    document.addEventListener('touchstart', onTap)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('mousedown', onTap)
      document.removeEventListener('touchstart', onTap)
    }
  }, [open])

  if (QUICK_ADD_HIDDEN_ON.includes(pathname)) return null

  return (
    <div
      ref={root}
      className="sm:hidden fixed right-4 z-40 flex flex-col items-end gap-3"
      style={{ bottom: 'calc(4.5rem + env(safe-area-inset-bottom))' }}
    >
      {open && (
        <ul id="quick-add-menu" className="neon-panel rounded-xl p-2 w-64 space-y-1" aria-label="Add or create">
          {ITEMS.map((item) => (
            <li key={item.to}>
              <Link to={item.to} className="flex items-center gap-3 rounded-lg px-3 py-3 hover:bg-white/10">
                <span aria-hidden className="text-2xl">{item.icon}</span>
                <span>
                  <span className="block font-semibold">{item.label}</span>
                  <span className="block text-xs text-gray-400">{item.hint}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <button
        type="button"
        aria-label={open ? 'Close add menu' : 'Add or create'}
        aria-expanded={open}
        aria-controls="quick-add-menu"
        onClick={() => setOpen((o) => !o)}
        className="btn btn-primary h-14 w-14 rounded-full text-3xl leading-none shadow-lg"
      >
        {open ? '×' : '+'}
      </button>
    </div>
  )
}
