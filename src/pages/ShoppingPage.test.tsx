import '@testing-library/jest-dom'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ShoppingPage } from './ShoppingPage'

const mocks = vi.hoisted(() => ({ state: {} as any }))
vi.mock('../hooks/useMatching', () => ({ useMatching: () => mocks.state }))
vi.mock('../hooks/usePrefs', () => ({ usePrefs: () => ({ prefs: { no_egg: false, no_dairy: false, units: 'oz' } }) }))
vi.mock('../contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 'u1' } }) }))
vi.mock('../components/Header', () => ({ Header: () => null }))

const prod = (t: string) => ({ id: t, generic_type: t })
const rec = (id: string, name: string, types: string[]) => ({ id, name, kind: 'classic', ingredients: types.map((t, i) => ({ id: id + i, generic_type: t, optional: false })) })

beforeEach(() => {
  mocks.state = { loading: false, error: null, ownedProducts: [prod('gin'), prod('campari')], recipes: [rec('n', 'Negroni', ['gin', 'campari', 'sweet_vermouth']), rec('a', 'Americano', ['campari', 'sweet_vermouth'])] }
})
const go = () => render(<MemoryRouter><ShoppingPage /></MemoryRouter>)

describe('ShoppingPage', () => {
  it('ranks the type that unlocks drinks and lists them', () => {
    go()
    expect(screen.getByRole('heading', { name: 'Sweet vermouth' })).toBeInTheDocument()
    expect(screen.getByText(/Unlocks/)).toHaveTextContent('Unlocks 2 drinks right away')
    expect(screen.getByText('Negroni, Americano')).toBeInTheDocument()
  })
  it('asks you to add bottles when the bar is empty', () => {
    mocks.state = { ...mocks.state, ownedProducts: [] }
    go()
    expect(screen.getByRole('link', { name: /add bottles first/i })).toHaveAttribute('href', '/scan')
  })
  it('says so when there is nothing left to buy', () => {
    mocks.state = { ...mocks.state, recipes: [] }
    go()
    expect(screen.getByText(/Nothing to buy for now/)).toBeInTheDocument()
  })
})
