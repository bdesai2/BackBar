import '@testing-library/jest-dom'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { TonightPage } from './TonightPage'
import type { RecipeWithIngredients } from '../lib/matching'

const mocks = vi.hoisted(() => ({ matching: null as any, recipes: [] as any[], log: new Map<string, any>() }))
vi.mock('../hooks/useMatching', () => ({ useMatching: () => ({ matching: mocks.matching, recipes: mocks.recipes, ownedProducts: [], loading: false, error: null }) }))
vi.mock('../hooks/useRecipeLog', () => ({ useRecipeLog: () => ({ log: mocks.log, error: null, markMade: vi.fn(), rate: vi.fn(), toggleFavorite: vi.fn(), toggleWantToTry: vi.fn() }) }))
vi.mock('../hooks/usePrefs', () => ({ usePrefs: () => ({ prefs: { no_egg: true, no_dairy: true, units: 'oz' }, error: null, update: vi.fn() }) }))
vi.mock('../contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 'u1' } }) }))
vi.mock('../components/Header', () => ({ Header: () => null }))

const mk = (id: string, name: string, flavors: string[], types: string[]): RecipeWithIngredients =>
  ({
    id, name, kind: 'classic', glass: 'coupe', garnish: null, image_path: null, steps: [], flavors,
    ingredients: types.map((generic_type, i) => ({ id: id + i, recipe_id: id, generic_type, amount: 1.5, unit: 'oz', optional: false })),
  }) as unknown as RecipeWithIngredients

const neg = mk('a', 'Negroni', ['bitter'], ['gin', 'campari', 'sweet_vermouth'])
const daq = mk('b', 'Daiquiri', ['fruity'], ['rum', 'lime_juice', 'simple_syrup'])
const render_ = () => render(<MemoryRouter><TonightPage /></MemoryRouter>)

beforeEach(() => {
  mocks.log = new Map()
  mocks.recipes = [neg, daq]
  mocks.matching = { canMake: [neg, daq], oneAwayFrom: [], impossible: [] }
})

describe('TonightPage', () => {
  it('shows one pick with a reason, and another on request', () => {
    render_()
    const first = screen.getByTestId('tonight-pick').textContent
    expect(screen.getByTestId('tonight-reasons').children.length).toBeGreaterThan(0)
    fireEvent.click(screen.getByRole('button', { name: /show me another/i }))
    expect(screen.getByTestId('tonight-pick').textContent).not.toBe(first)
  })
  it('narrows by strength', () => {
    render_()
    fireEvent.click(screen.getByRole('button', { name: 'Non-alcoholic' }))
    expect(screen.getByTestId('tonight-empty')).toHaveTextContent(/non-alcoholic/i)
  })
  it('points to the inventory when nothing can be made', () => {
    mocks.matching = { canMake: [], oneAwayFrom: [], impossible: [neg, daq] }
    render_()
    expect(screen.getByRole('link', { name: /add your bottles/i })).toHaveAttribute('href', '/inventory')
  })
  it('asks for a few favorites until it knows your taste, then shows it', () => {
    render_()
    expect(screen.getByTestId('taste-profile')).toHaveTextContent(/after 3/i)
    const entry = (id: string, over = {}) => ({ recipe_id: id, made_count: 0, last_made_at: null, rating: null, is_favorite: false, want_to_try: false, ...over })
    const more = [mk('c', 'Boulevardier', ['bitter'], ['bourbon_or_rye', 'campari']), mk('d', 'Americano', ['bitter'], ['campari', 'soda_water'])]
    mocks.recipes = [neg, daq, ...more]
    mocks.log = new Map([['a', entry('a', { is_favorite: true })], ['c', entry('c', { is_favorite: true })], ['d', entry('d', { want_to_try: true })]])
    render_()
    expect(screen.getAllByTestId('taste-profile')[1]).toHaveTextContent(/Bitter/)
  })
})
