import '@testing-library/jest-dom'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { CreateDrinkPage } from './CreateDrinkPage'

const mocks = vi.hoisted(() => ({ state: {} as any, createDrink: vi.fn(), saveDrink: vi.fn() }))
vi.mock('../hooks/useMatching', () => ({ useMatching: () => mocks.state }))
vi.mock('../hooks/usePrefs', () => ({ usePrefs: () => ({ prefs: { no_egg: true, no_dairy: true, units: 'oz' } }) }))
vi.mock('../contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 'u1' } }) }))
vi.mock('../components/Header', () => ({ Header: () => null }))
vi.mock('../lib/recipePhotoApi', () => ({ requestPhoto: vi.fn().mockResolvedValue('private:u1/r.jpg') }))
vi.mock('../lib/customDrinkApi', () => ({ createDrink: mocks.createDrink, saveDrink: mocks.saveDrink }))

const prod = (generic_type: string, brand = 'Brand', name = generic_type, category = 'spirit') => ({ id: generic_type, generic_type, brand, name, category })
const drink = (name: string, types: string[]) => ({
  name, glass: 'coupe', garnish: 'Lemon twist', steps: ['Shake.'], note: 'Tasty.', flavors: ['citrus'], color: 'yellow',
  ingredients: types.map((generic_type) => ({ generic_type, amount: 1, unit: 'oz', optional: false })),
})

beforeEach(() => {
  mocks.createDrink.mockReset()
  mocks.saveDrink.mockReset()
  mocks.state = { loading: false, error: null, recipes: [], ownedProducts: [prod('gin', 'Tanqueray', 'London Dry'), prod('campari', 'Campari', 'Bitter', 'liqueur')] }
})
const go = () => render(<MemoryRouter><CreateDrinkPage /></MemoryRouter>)

describe('CreateDrinkPage', () => {
  it('asks you to add bottles when you own fewer than two', () => {
    mocks.state = { ...mocks.state, ownedProducts: [prod('gin')] }
    go()
    expect(screen.getByRole('link', { name: /add bottles/i })).toHaveAttribute('href', '/scan')
    expect(screen.queryByRole('button', { name: /create a drink/i })).not.toBeInTheDocument()
  })

  it('sends the picked mood and shows the drink with the bottle you own, plus the one-bottle-away drink', async () => {
    mocks.createDrink.mockResolvedValue({
      drink: drink('Copper Hour', ['gin', 'campari']),
      upgrade: { bottle_type: 'sweet_vermouth', reason: 'Adds depth.', drink: drink('Ember', ['gin', 'campari', 'sweet_vermouth']) },
    })
    go()
    fireEvent.click(screen.getByRole('button', { name: 'Citrus' }))
    fireEvent.click(screen.getByRole('button', { name: 'Strong' }))
    fireEvent.click(screen.getByRole('button', { name: /✨ Create a drink/ }))

    expect(await screen.findByText('Copper Hour')).toBeInTheDocument()
    expect(mocks.createDrink).toHaveBeenCalledWith(
      expect.objectContaining({ mood: { flavors: ['citrus'], strength: 'strong', base: null, notes: '' }, ownedBottleTypes: ['gin', 'campari'], diet: { no_egg: true, no_dairy: true } })
    )
    expect(screen.getAllByText(/Tanqueray London Dry/).length).toBeGreaterThan(0)
    expect(screen.getByText(/One bottle away: add Sweet vermouth/)).toBeInTheDocument()
    expect(screen.getByText('Ember')).toBeInTheDocument()
  })

  it('shows an error when the drink cannot be made', async () => {
    mocks.createDrink.mockRejectedValue(new Error('That one used something you do not have. Try again.'))
    go()
    fireEvent.click(screen.getByRole('button', { name: /✨ Create a drink/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/something you do not have/)
  })

  it('saves a drink to the user and confirms', async () => {
    mocks.createDrink.mockResolvedValue({ drink: drink('Copper Hour', ['gin', 'campari']), upgrade: null })
    mocks.saveDrink.mockResolvedValue('new-id-1')
    go()
    fireEvent.click(screen.getByRole('button', { name: /✨ Create a drink/ }))
    await screen.findByText('Copper Hour')
    fireEvent.click(screen.getByRole('button', { name: /save to my recipes/i }))
    await waitFor(() => expect(screen.getByText(/Saved to your recipes/)).toBeInTheDocument())
    expect(screen.getByRole('link', { name: /see it in recipes/i })).toHaveAttribute('href', '/recipes?open=new-id-1')
    expect(mocks.saveDrink).toHaveBeenCalledWith('u1', expect.objectContaining({ name: 'Copper Hour' }), { flavors: [], strength: null, base: null, notes: '' })
  })

  it('sends what you type about the occasion, tidied up, and keeps it for saving', async () => {
    mocks.createDrink.mockResolvedValue({ drink: drink('Copper Hour', ['gin', 'campari']), upgrade: null })
    mocks.saveDrink.mockResolvedValue(undefined)
    go()
    fireEvent.change(screen.getByLabelText(/tell us more/i), { target: { value: '  Birthday   for a friend\n who loves gardening ' } })
    fireEvent.click(screen.getByRole('button', { name: /✨ Create a drink/ }))
    await screen.findByText('Copper Hour')
    expect(mocks.createDrink).toHaveBeenCalledWith(
      expect.objectContaining({ mood: expect.objectContaining({ notes: 'Birthday for a friend who loves gardening' }) })
    )
    fireEvent.click(screen.getByRole('button', { name: /save to my recipes/i }))
    await waitFor(() => expect(mocks.saveDrink).toHaveBeenCalled())
    expect(mocks.saveDrink.mock.calls[0][2].notes).toBe('Birthday for a friend who loves gardening')
  })
  it('caps the text box at 300 characters', () => {
    go()
    expect(screen.getByLabelText(/tell us more/i)).toHaveAttribute('maxlength', '300')
  })
  it('limits the mood to three flavors', () => {
    go()
    for (const f of ['Citrus', 'Fruity', 'Tropical', 'Sweet']) fireEvent.click(screen.getByRole('button', { name: f }))
    expect(screen.getByRole('button', { name: 'Sweet' })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('button', { name: 'Tropical' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('shows a dream drink that ignores your bottles, says what you would need, and saves it', async () => {
    mocks.createDrink.mockResolvedValue({
      drink: drink('Copper Hour', ['gin', 'campari']),
      upgrade: null,
      dream: drink('Smoke Signal', ['mezcal', 'gin']),
    })
    mocks.saveDrink.mockResolvedValue('dream-id')
    go()
    fireEvent.click(screen.getByRole('button', { name: /✨ Create a drink/ }))
    expect(await screen.findByText('Smoke Signal')).toBeInTheDocument()
    expect(screen.getByText(/The dream version/)).toBeInTheDocument()
    expect(screen.getByText(/You'd need: Mezcal/)).toBeInTheDocument()
    expect(screen.getAllByText('Mezcal').some((el) => el.getAttribute('data-missing') === 'true')).toBe(true)

    const panels = screen.getAllByTestId('drink-panel')
    fireEvent.click(panels[1].querySelector('button')!)
    await waitFor(() => expect(mocks.saveDrink).toHaveBeenCalledWith('u1', expect.objectContaining({ name: 'Smoke Signal' }), expect.anything()))
    await waitFor(() => expect(screen.getByRole('link', { name: /see it in recipes/i })).toHaveAttribute('href', '/recipes?open=dream-id'))
  })

  it('shows a save error under the drink you tried to save', async () => {
    mocks.createDrink.mockResolvedValue({ drink: drink('Copper Hour', ['gin', 'campari']), upgrade: null, dream: drink('Smoke Signal', ['mezcal', 'gin']) })
    mocks.saveDrink.mockRejectedValue(new Error('You already saved this drink.'))
    go()
    fireEvent.click(screen.getByRole('button', { name: /✨ Create a drink/ }))
    await screen.findByText('Smoke Signal')
    fireEvent.click(screen.getAllByTestId('drink-panel')[1].querySelector('button')!)
    const msg = await screen.findByText('You already saved this drink.')
    expect(screen.getAllByTestId('drink-panel')[1]).toContainElement(msg)
  })

  it('offers a No alcohol option that hides the base spirit and sends a mocktail request', async () => {
    mocks.createDrink.mockResolvedValue({ drink: drink('Orchard Spritz', ['lime_juice', 'ginger_beer']), upgrade: null, dream: null })
    go()
    expect(screen.getByLabelText('Base spirit')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'No alcohol' }))
    expect(screen.getByRole('button', { name: 'No alcohol' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.queryByLabelText('Base spirit')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /✨ Create a drink/ }))
    await screen.findByText('Orchard Spritz')
    expect(mocks.createDrink).toHaveBeenCalledWith(expect.objectContaining({ mood: expect.objectContaining({ strength: 'none' }) }))
  })
})
