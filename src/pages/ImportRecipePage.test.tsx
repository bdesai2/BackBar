import '@testing-library/jest-dom'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ImportRecipePage } from './ImportRecipePage'
import { normalizeUrl } from '../lib/importUrl'

const mocks = vi.hoisted(() => ({ importDrink: vi.fn(), saveDrink: vi.fn(), loading: false }))
vi.mock('../hooks/useMatching', () => ({
  useMatching: () => ({
    loading: mocks.loading, error: null, recipes: [],
    ownedProducts: [{ id: 'g', generic_type: 'gin', brand: 'Tanqueray', name: 'London Dry', category: 'spirit' }],
  }),
}))
vi.mock('../hooks/usePrefs', () => ({ usePrefs: () => ({ prefs: { no_egg: true, no_dairy: true, units: 'oz' } }) }))
vi.mock('../contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 'u1' } }) }))
vi.mock('../components/Header', () => ({ Header: () => null }))
vi.mock('../lib/recipePhotoApi', () => ({ requestPhoto: vi.fn().mockResolvedValue('private:u1/r.jpg') }))
vi.mock('../lib/customDrinkApi', () => ({ importDrink: mocks.importDrink, saveDrink: mocks.saveDrink }))

const drink = {
  name: 'Garden Gimlet', glass: 'coupe', garnish: null, steps: ['Shake.'], note: '', flavors: ['herbal'], color: 'green',
  ingredients: [
    { generic_type: 'gin', amount: 2, unit: 'oz', optional: false },
    { generic_type: 'cucumber_syrup', amount: 0.75, unit: 'oz', optional: false },
  ],
}
const go = () => render(<MemoryRouter><ImportRecipePage /></MemoryRouter>)

beforeEach(() => {
  mocks.importDrink.mockReset()
  mocks.saveDrink.mockReset()
  mocks.loading = false
})

describe('normalizeUrl', () => {
  it('adds https and rejects things that are not links', () => {
    expect(normalizeUrl('example.com/a')).toBe('https://example.com/a')
    expect(normalizeUrl(' https://example.com/a ')).toBe('https://example.com/a')
    expect(normalizeUrl('http://example.com/a')).toBeNull()
    expect(normalizeUrl('hello world')).toBeNull()
    expect(normalizeUrl('localhost')).toBeNull()
    expect(normalizeUrl('')).toBeNull()
  })
})

describe('ImportRecipePage', () => {
  it('imports from a link, highlights what you lack, and saves with the site as the source', async () => {
    mocks.importDrink.mockResolvedValue(drink)
    mocks.saveDrink.mockResolvedValue('r-1')
    go()
    fireEvent.change(screen.getByLabelText('Recipe link'), { target: { value: 'www.example.com/gimlet' } })
    fireEvent.click(screen.getByRole('button', { name: /Import recipe/ }))

    expect(await screen.findByText('Garden Gimlet')).toBeInTheDocument()
    expect(mocks.importDrink).toHaveBeenCalledWith(expect.objectContaining({ url: 'https://www.example.com/gimlet', text: undefined }))
    expect(screen.getByText(/Tanqueray London Dry/)).not.toHaveAttribute('data-missing')
    expect(screen.getByText('Cucumber syrup')).toHaveAttribute('data-missing', 'true')

    fireEvent.click(screen.getByRole('button', { name: /Save to my recipes/ }))
    await waitFor(() => expect(screen.getByRole('link', { name: /See it in Recipes/ })).toHaveAttribute('href', '/recipes?open=r-1'))
    expect(mocks.saveDrink).toHaveBeenCalledWith('u1', expect.objectContaining({ name: 'Garden Gimlet' }), expect.anything(), { source: 'example.com', url: 'https://www.example.com/gimlet' })
  })

  it('imports from a description and saves it as "My own"', async () => {
    mocks.importDrink.mockResolvedValue(drink)
    mocks.saveDrink.mockResolvedValue('r-2')
    go()
    fireEvent.click(screen.getByRole('button', { name: /Describe it/ }))
    const btn = screen.getByRole('button', { name: /Import recipe/ })
    expect(btn).toBeDisabled()
    fireEvent.change(screen.getByLabelText('Recipe or description'), { target: { value: 'a cucumber gin gimlet served up' } })
    fireEvent.click(btn)
    await screen.findByText('Garden Gimlet')
    expect(mocks.importDrink).toHaveBeenCalledWith(expect.objectContaining({ url: undefined, text: 'a cucumber gin gimlet served up' }))
    fireEvent.click(screen.getByRole('button', { name: /Save to my recipes/ }))
    await waitFor(() => expect(mocks.saveDrink).toHaveBeenCalled())
    expect(mocks.saveDrink.mock.calls[0][3]).toEqual({ source: 'My own' })
  })

  it('does not call the service for a bad link', () => {
    go()
    fireEvent.change(screen.getByLabelText('Recipe link'), { target: { value: 'http://example.com/a' } })
    fireEvent.click(screen.getByRole('button', { name: /Import recipe/ }))
    expect(screen.getByRole('alert')).toHaveTextContent(/https/)
    expect(mocks.importDrink).not.toHaveBeenCalled()
  })

  it('shows the service error', async () => {
    mocks.importDrink.mockRejectedValue(new Error('That page does not look like a drink recipe.'))
    go()
    fireEvent.change(screen.getByLabelText('Recipe link'), { target: { value: 'https://example.com/a' } })
    fireEvent.click(screen.getByRole('button', { name: /Import recipe/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/does not look like a drink/)
  })

  it('does not claim anything is missing, or that you have it all, while the inventory is still loading', async () => {
    mocks.loading = true
    mocks.importDrink.mockResolvedValue(drink)
    go()
    fireEvent.change(screen.getByLabelText('Recipe link'), { target: { value: 'https://example.com/a' } })
    fireEvent.click(screen.getByRole('button', { name: /Import recipe/ }))
    await screen.findByText('Garden Gimlet')
    expect(document.querySelector('[data-missing]')).toBeNull()
    expect(screen.queryByText(/You have everything/)).not.toBeInTheDocument()
    expect(screen.queryByText(/do not have are highlighted/)).not.toBeInTheDocument()
  })
})
