import '@testing-library/jest-dom'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, within } from '@testing-library/react'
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
    const cards = within(screen.getByTestId('unlock-cards'))
    expect(cards.getByRole('button', { name: 'Open Negroni' })).toBeInTheDocument()
    expect(cards.getByRole('button', { name: 'Open Americano' })).toBeInTheDocument()
  })
  it('shows mini cards for drinks that get closer, with what they still need, and opens the recipe on click', () => {
    mocks.state = { ...mocks.state, ownedProducts: [prod('gin')], recipes: [rec('n', 'Negroni', ['gin', 'campari', 'sweet_vermouth'])] }
    go()
    const sections = screen.getAllByTestId('closer-cards')
    expect(within(sections[0]).getByText(/Still needs (Campari|Sweet vermouth)/)).toBeInTheDocument()
    fireEvent.click(within(sections[0]).getByRole('button', { name: 'Open Negroni' }))
    expect(screen.getByRole('heading', { name: 'Negroni', level: 2 })).toBeInTheDocument()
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

describe('ShoppingPage ingredient links', () => {
  it('links each bottle to every drink that uses it', () => {
    go()
    expect(screen.getByRole('link', { name: 'Sweet vermouth' })).toHaveAttribute('href', '/recipes?ingredient=sweet_vermouth')
  })
})
