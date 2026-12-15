import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { RecipesPage } from './RecipesPage'
import type { RecipeWithIngredients } from '../lib/matching'

const mocks = vi.hoisted(() => ({ matching: {} as any, prefs: {} as any, update: vi.fn(), log: new Map<string, any>(), toggleFavorite: vi.fn() }))

vi.mock('../hooks/useMatching', () => ({ useMatching: () => ({ matching: mocks.matching, loading: false, error: null }) }))
vi.mock('../hooks/useRecipeLog', () => ({ useRecipeLog: () => ({ log: mocks.log, error: null, markMade: vi.fn(), rate: vi.fn(), toggleFavorite: mocks.toggleFavorite, toggleWantToTry: vi.fn() }) }))
vi.mock('../hooks/usePrefs', () => ({ usePrefs: () => ({ prefs: mocks.prefs, error: null, update: mocks.update }) }))
vi.mock('../contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 'u1' } }) }))
vi.mock('../components/Header', () => ({ Header: () => null }))

const mk = (id: string, name: string, types: string[], amount = 1.5): RecipeWithIngredients =>
  ({
    id, name, kind: 'classic', glass: 'coupe', garnish: null, image_path: null, steps: [],
    ingredients: types.map((generic_type, i) => ({ id: `${id}${i}`, recipe_id: id, generic_type, amount, unit: 'oz', optional: false })),
  }) as unknown as RecipeWithIngredients

beforeEach(() => {
  mocks.update.mockClear()
  mocks.toggleFavorite.mockClear()
  mocks.log = new Map()
  mocks.prefs = { no_egg: true, no_dairy: true, units: 'oz' }
  mocks.matching = {
    canMake: [mk('a', 'Negroni', ['gin', 'campari'])],
    oneAwayFrom: [],
    impossible: [mk('b', 'Ramos Fizz', ['gin', 'egg_white', 'cream'])],
  }
})

describe('RecipesPage preferences', () => {
  it('hides egg/dairy recipes by default and says how many', () => {
    render(<MemoryRouter><RecipesPage /></MemoryRouter>)
    expect(screen.getByText('Negroni')).toBeInTheDocument()
    expect(screen.queryByText('Ramos Fizz')).not.toBeInTheDocument()
    expect(screen.getByText(/1 hidden by your egg\/dairy preferences/)).toBeInTheDocument()
  })

  it('shows egg recipes again when the filter is turned off, and saves the change', () => {
    mocks.prefs = { no_egg: false, no_dairy: false, units: 'oz' }
    render(<MemoryRouter><RecipesPage /></MemoryRouter>)
    expect(screen.getByText('Ramos Fizz')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'No egg' }))
    expect(mocks.update).toHaveBeenCalledWith({ no_egg: true })
  })

  it('shows amounts in the unit chosen in Settings; the page has no Units filter', () => {
    mocks.prefs = { no_egg: true, no_dairy: true, units: 'ml' }
    render(<MemoryRouter><RecipesPage /></MemoryRouter>)
    expect(screen.getAllByText(/45 ml/).length).toBeGreaterThan(0)
    expect(screen.queryByText('Units')).not.toBeInTheDocument()
  })
  it('filters by strength', () => {
    mocks.prefs = { no_egg: false, no_dairy: false, units: 'oz' }
    render(<MemoryRouter><RecipesPage /></MemoryRouter>)
    fireEvent.click(screen.getByRole('button', { name: 'Non-alcoholic' }))
    expect(screen.queryByText('Negroni')).not.toBeInTheDocument()
  })
})

describe('RecipesPage ?status=canMake', () => {
  it('shows only makeable recipes when opened from the Can make tab', () => {
    mocks.prefs = { no_egg: false, no_dairy: false, units: 'oz' }
    render(<MemoryRouter initialEntries={['/recipes?status=canMake']}><RecipesPage /></MemoryRouter>)
    expect(screen.getByText('Negroni')).toBeInTheDocument()
    expect(screen.queryByText('Ramos Fizz')).not.toBeInTheDocument()
  })
})

describe('RecipesPage ?open=<id>', () => {
  it('opens that recipe in the popup once the list has loaded', () => {
    mocks.prefs = { no_egg: false, no_dairy: false, units: 'oz' }
    render(<MemoryRouter initialEntries={['/recipes?open=b']}><RecipesPage /></MemoryRouter>)
    expect(screen.getByRole('heading', { level: 2, name: 'Ramos Fizz' })).toBeInTheDocument()
  })
  it('does nothing for an unknown id', () => {
    render(<MemoryRouter initialEntries={['/recipes?open=nope']}><RecipesPage /></MemoryRouter>)
    expect(screen.queryByRole('heading', { level: 2 })).not.toBeInTheDocument()
  })
})

describe('RecipesPage ingredient and My drinks filters', () => {
  const go = (url = '/recipes') => render(<MemoryRouter initialEntries={[url]}><RecipesPage /></MemoryRouter>)
  beforeEach(() => {
    mocks.prefs = { no_egg: false, no_dairy: false, units: 'oz' }
  })

  it('clicking an ingredient on a card shows only the drinks that use it, and the chip clears it', () => {
    mocks.matching = {
      canMake: [mk('a', 'Negroni', ['gin', 'campari']), mk('c', 'Americano', ['campari', 'soda'])],
      oneAwayFrom: [],
      impossible: [mk('b', 'Martini', ['gin', 'dry_vermouth'])],
    }
    go()
    expect(screen.getByText('Martini')).toBeInTheDocument()
    fireEvent.click(screen.getAllByRole('button', { name: 'Drinks with Campari' })[0])
    expect(screen.getByTestId('ingredient-filter')).toHaveTextContent('Drinks with Campari')
    expect(screen.getByTestId('ingredient-filter')).toHaveTextContent('2 found')
    expect(screen.queryByText('Martini')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Clear ingredient filter' }))
    expect(screen.getByText('Martini')).toBeInTheDocument()
  })

  it('opens already filtered from /recipes?ingredient=', () => {
    go('/recipes?ingredient=egg_white')
    expect(screen.getByTestId('ingredient-filter')).toHaveTextContent('Egg white')
    expect(screen.getByText('Ramos Fizz')).toBeInTheDocument()
    expect(screen.queryByText('Negroni')).not.toBeInTheDocument()
  })

  it('filters to favorites, and the chip state follows the address', () => {
    mocks.log = new Map([['b', { recipe_id: 'b', made_count: 0, last_made_at: null, rating: null, is_favorite: true, want_to_try: false }]])
    go()
    fireEvent.click(screen.getByRole('button', { name: 'Favorites' }))
    expect(screen.getByRole('button', { name: 'Favorites' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('Ramos Fizz')).toBeInTheDocument()
    expect(screen.queryByText('Negroni')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Favorites' }))
    expect(screen.getByText('Negroni')).toBeInTheDocument()
  })

  it('"Made" excludes drinks that were only favorited', () => {
    mocks.log = new Map([['b', { recipe_id: 'b', made_count: 0, last_made_at: null, rating: null, is_favorite: true, want_to_try: false }]])
    go('/recipes?mine=made')
    expect(screen.getByText(/0 recipes found/)).toBeInTheDocument()
  })

  it('the heart on a card saves a favorite without opening the recipe', () => {
    go()
    fireEvent.click(screen.getByRole('button', { name: 'Add Negroni to favorites' }))
    expect(mocks.toggleFavorite).toHaveBeenCalledWith('a')
    expect(screen.queryByRole('heading', { name: 'Negroni', level: 2 })).not.toBeInTheDocument()
  })
})
