import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'

const mocks = vi.hoisted(() => ({ signedPhotoUrl: vi.fn(), requestPhoto: vi.fn() }))
vi.mock('../lib/recipePhotoApi', () => ({
  PRIVATE_PREFIX: 'private:',
  isPrivatePhoto: (p: string | null | undefined) => !!p && p.startsWith('private:'),
  signedPhotoUrl: mocks.signedPhotoUrl,
  requestPhoto: mocks.requestPhoto,
}))

import { RecipePhoto } from './RecipeImage'
import { RecipeModal } from './RecipeModal'
import type { RecipeWithIngredients } from '../lib/matching'

const custom = (over: object = {}) =>
  ({ id: 'r1', name: 'Yuletide Ember', kind: 'custom', user_id: 'u1', glass: 'mug', garnish: null, image_path: null, steps: [], ingredients: [], ...over }) as unknown as RecipeWithIngredients

beforeEach(() => vi.clearAllMocks())

describe('RecipePhoto', () => {
  it('shows a public photo directly', () => {
    render(<RecipePhoto path="/img/recipes/negroni.jpg" alt="Negroni" />)
    expect(screen.getByAltText('Negroni')).toHaveAttribute('src', '/img/recipes/negroni.jpg')
    expect(mocks.signedPhotoUrl).not.toHaveBeenCalled()
  })
  it('shows a private photo through a signed link', async () => {
    mocks.signedPhotoUrl.mockResolvedValue('https://signed.example/p.jpg')
    render(<RecipePhoto path="private:u1/r1.jpg" alt="Mine" />)
    await waitFor(() => expect(screen.getByAltText('Mine')).toHaveAttribute('src', 'https://signed.example/p.jpg'))
  })
  it('falls back to the placeholder when no link can be made', async () => {
    mocks.signedPhotoUrl.mockResolvedValue(null)
    render(<RecipePhoto path="private:u1/r1.jpg" alt="Mine" />)
    expect(screen.getByRole('img', { name: /No photo for Mine/ })).toBeInTheDocument()
  })
})

describe('RecipeModal photo button', () => {
  it('offers to make a photo for a custom recipe without one, then shows it', async () => {
    mocks.requestPhoto.mockResolvedValue('private:u1/r1.jpg')
    mocks.signedPhotoUrl.mockResolvedValue('https://signed.example/p.jpg')
    render(<RecipeModal recipe={custom()} canMake units="oz" onClose={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: /Make a photo/ }))
    await waitFor(() => expect(screen.getByAltText('Yuletide Ember')).toHaveAttribute('src', 'https://signed.example/p.jpg'))
    expect(mocks.requestPhoto).toHaveBeenCalledWith('r1')
    expect(screen.queryByRole('button', { name: /Make a photo/ })).not.toBeInTheDocument()
  })
  it('shows the error and keeps the button when it fails', async () => {
    mocks.requestPhoto.mockRejectedValue(new Error('You have used all 15 photos for today. Try again tomorrow.'))
    render(<RecipeModal recipe={custom()} canMake units="oz" onClose={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: /Make a photo/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent('all 15 photos')
    expect(screen.getByRole('button', { name: /Make a photo/ })).toBeEnabled()
  })
  it('does not offer it for shared recipes or ones that already have a photo', () => {
    const first = render(<RecipeModal recipe={custom({ kind: 'classic', user_id: null })} canMake units="oz" onClose={vi.fn()} />)
    expect(screen.queryByRole('button', { name: /Make a photo/ })).not.toBeInTheDocument()
    first.unmount()
    render(<RecipeModal recipe={custom({ image_path: '/img/recipes/x.jpg' })} canMake units="oz" onClose={vi.fn()} />)
    expect(screen.queryByRole('button', { name: /Make a photo/ })).not.toBeInTheDocument()
  })
})

describe('RecipeModal history', () => {
  const entry = { recipe_id: 'r1', made_count: 2, last_made_at: new Date().toISOString(), rating: 4, is_favorite: false, want_to_try: false }
  it('shows Untested for a custom recipe that has not been made', () => {
    render(<RecipeModal recipe={custom()} canMake units="oz" onClose={vi.fn()} />)
    expect(screen.getByTestId('recipe-log')).toHaveTextContent('Untested')
  })
  it('shows made count and rating, and lets you rate and mark it made', () => {
    const onMade = vi.fn()
    const onRate = vi.fn()
    render(<RecipeModal recipe={custom()} canMake={false} units="oz" log={entry} onMade={onMade} onRate={onRate} onClose={vi.fn()} />)
    expect(screen.getByTestId('recipe-log')).toHaveTextContent('Tested · ★★★★ · Made 2 times · last today')
    fireEvent.click(screen.getByRole('button', { name: '5 stars' }))
    expect(onRate).toHaveBeenCalledWith(5)
    fireEvent.click(screen.getByRole('button', { name: /I Made This/ }))
    expect(onMade).toHaveBeenCalled()
  })
  it('shows nothing about history for a classic you have not made', () => {
    render(<RecipeModal recipe={custom({ kind: 'classic', user_id: null })} canMake units="oz" onClose={vi.fn()} />)
    expect(screen.queryByTestId('recipe-log')).not.toBeInTheDocument()
  })
})

describe('RecipeModal favorites, want to try and ingredient links', () => {
  const base = { recipe_id: 'r1', made_count: 0, last_made_at: null, rating: null, is_favorite: false, want_to_try: false }
  it('toggles favorite and want to try', () => {
    const fav = vi.fn()
    const want = vi.fn()
    render(<RecipeModal recipe={custom({ kind: 'classic' })} canMake units="oz" onToggleFavorite={fav} onToggleWantToTry={want} onClose={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: /♡ Favorite/ }))
    fireEvent.click(screen.getByRole('button', { name: /Add to want to try/ }))
    expect(fav).toHaveBeenCalled()
    expect(want).toHaveBeenCalled()
  })
  it('reflects saved state', () => {
    render(<RecipeModal recipe={custom({ kind: 'classic' })} canMake units="oz" log={{ ...base, is_favorite: true, want_to_try: true }} onToggleFavorite={vi.fn()} onToggleWantToTry={vi.fn()} onClose={vi.fn()} />)
    expect(screen.getByRole('button', { name: /♥ Favorite/ })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: /🔖 Want to try/ })).toHaveAttribute('aria-pressed', 'true')
  })
  it('does not offer a rating or a made line for a drink that has only been favorited', () => {
    render(<RecipeModal recipe={custom({ kind: 'classic' })} canMake units="oz" log={{ ...base, is_favorite: true }} onRate={vi.fn()} onToggleFavorite={vi.fn()} onClose={vi.fn()} />)
    expect(screen.queryByRole('group', { name: 'Your rating' })).not.toBeInTheDocument()
    expect(screen.queryByTestId('recipe-log')).not.toBeInTheDocument()
  })
  it('ingredients are buttons that report their type', () => {
    const onIng = vi.fn()
    const r = custom({ kind: 'classic', ingredients: [{ generic_type: 'gin', amount: 2, unit: 'oz', optional: false }] })
    render(<RecipeModal recipe={r} canMake units="oz" onIngredientClick={onIng} onClose={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Drinks with Gin' }))
    expect(onIng).toHaveBeenCalledWith('gin')
  })
})
