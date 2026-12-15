import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { RecipeCard } from './RecipeCard'
import type { RecipeWithIngredients } from '../lib/matching'

const recipe = (over: Partial<RecipeWithIngredients> = {}): RecipeWithIngredients =>
  ({
    id: 'r1', name: 'Godfather', kind: 'classic', glass: 'rocks', garnish: null, image_path: 'docs/prototype/img/godfather.jpg',
    ingredients: [
      { id: 'i1', recipe_id: 'r1', generic_type: 'blended_malt_scotch', amount: 1.5, unit: 'oz', optional: false },
      { id: 'i2', recipe_id: 'r1', generic_type: 'angostura_aromatic', amount: 2, unit: 'dash', optional: false },
    ],
    ...over,
  }) as unknown as RecipeWithIngredients

const renderCard = (r: RecipeWithIngredients, units: 'oz' | 'ml' = 'oz') =>
  render(<RecipeCard recipe={r} canMake={false} oneAway={false} units={units} onRecipeClick={vi.fn()} />)

describe('RecipeCard', () => {
  it('loads the photo from the served folder, not the legacy docs path', () => {
    renderCard(recipe())
    expect(screen.getByRole('img', { name: 'Godfather' })).toHaveAttribute('src', '/img/recipes/godfather.jpg')
  })
  it('shows a placeholder when there is no photo or the file fails', () => {
    const { unmount } = renderCard(recipe({ image_path: null }))
    expect(screen.getByRole('img', { name: /no photo for godfather/i })).toBeInTheDocument()
    unmount()
    renderCard(recipe())
    fireEvent.error(screen.getByRole('img', { name: 'Godfather' }))
    expect(screen.getByRole('img', { name: /no photo/i })).toBeInTheDocument()
  })
  it('formats amounts in the chosen units with readable names', () => {
    const { unmount } = renderCard(recipe(), 'oz')
    expect(screen.getByText(/Blended malt scotch - 1½ oz/)).toBeInTheDocument()
    expect(screen.getByText(/Angostura bitters - 2 dashes/)).toBeInTheDocument()
    unmount()
    renderCard(recipe(), 'ml')
    expect(screen.getByText(/Blended malt scotch - 45 ml/)).toBeInTheDocument()
  })
  it('scales amounts', () => {
    renderCard(recipe())
    fireEvent.click(screen.getByRole('button', { name: '×4' }))
    expect(screen.getByText(/Blended malt scotch - 6 oz/)).toBeInTheDocument()
  })
  it('tells you which untracked mixers you still need, and flags Can Make + mixers', () => {
    const r = recipe({
      ingredients: [
        { id: 'a', recipe_id: 'r1', generic_type: 'rum', amount: 2, unit: 'oz', optional: false },
        { id: 'b', recipe_id: 'r1', generic_type: 'mint', amount: 1, unit: 'ea', optional: false },
        { id: 'c', recipe_id: 'r1', generic_type: 'sugar', amount: 1, unit: 'tsp', optional: false },
      ],
    } as any)
    render(<RecipeCard recipe={r} canMake oneAway={false} units="oz" onRecipeClick={vi.fn()} />)
    expect(screen.getByText(/Also need on hand: mint, sugar/)).toBeInTheDocument()
    expect(screen.getByText(/Can Make \+ mixers/)).toBeInTheDocument()
  })
  it('shows no extras line for a bottles-only drink', () => {
    renderCard(recipe())
    expect(screen.queryByText(/Also need on hand/)).toBeNull()
  })
  it('shows strength and calories, and flavor and origin tags under the name', () => {
    const r = recipe({
      flavors: ['bitter', 'herbal'], origin_country: 'Italy',
      ingredients: [
        { id: 'a', recipe_id: 'r1', generic_type: 'gin', amount: 2.5, unit: 'oz', optional: false },
        { id: 'b', recipe_id: 'r1', generic_type: 'dry_vermouth', amount: 0.5, unit: 'oz', optional: false },
      ],
    } as never)
    renderCard(r)
    expect(screen.getByTestId('recipe-stats')).toHaveTextContent(/Strong · ~\d+% ABV · .*~\d+ kcal/)
    const tags = screen.getByTestId('recipe-tags')
    expect(tags).toHaveTextContent('Bitter')
    expect(tags).toHaveTextContent('Herbal')
    expect(tags).toHaveTextContent('Italy')
  })
  it('credits the creator on modern drinks only', () => {
    const { unmount } = renderCard(recipe({ kind: 'modern', source: 'Phil Ward · Death & Co, New York · 2007' } as never))
    expect(screen.getByTestId('recipe-credit')).toHaveTextContent('Created by Phil Ward · Death & Co, New York · 2007')
    unmount()
    renderCard(recipe({ kind: 'classic', source: 'IBA' } as never))
    expect(screen.queryByTestId('recipe-credit')).not.toBeInTheDocument()
  })
  it('shows the name of the bottle you own instead of the generic type', () => {
    render(<RecipeCard recipe={recipe()} canMake={false} oneAway={false} units="oz" owned={{ blended_malt_scotch: 'Monkey Shoulder' }} onRecipeClick={vi.fn()} />)
    expect(screen.getByText(/Monkey Shoulder/)).toBeInTheDocument()
  })
  it('highlights missing ingredients and keeps them visible past the first three', () => {
    const r = recipe({
      ingredients: [
        { id: 'a', recipe_id: 'r1', generic_type: 'gin', amount: 1, unit: 'oz', optional: false },
        { id: 'b', recipe_id: 'r1', generic_type: 'dry_vermouth', amount: 1, unit: 'oz', optional: false },
        { id: 'c', recipe_id: 'r1', generic_type: 'campari', amount: 1, unit: 'oz', optional: false },
        { id: 'd', recipe_id: 'r1', generic_type: 'orange_bitters', amount: 1, unit: 'dash', optional: false },
      ],
    } as never)
    render(<RecipeCard recipe={r} canMake={false} oneAway={false} units="oz" missing={['orange_bitters']} onRecipeClick={vi.fn()} />)
    const row = screen.getByText(/orange bitters/i).closest('[data-missing]')
    expect(row).not.toBeNull()
    expect(row).not.toHaveTextContent(/missing/i)
    expect(document.querySelectorAll('[data-missing]')).toHaveLength(1)
  })
})

describe('RecipeCard history badge', () => {
  const log = { recipe_id: 'r1', made_count: 3, last_made_at: '2026-12-10T00:00:00Z', rating: 5, is_favorite: false, want_to_try: false }
  it('marks an un-made custom recipe as untested', () => {
    render(<RecipeCard recipe={recipe({ kind: 'custom' })} canMake={false} oneAway={false} units="oz" onRecipeClick={vi.fn()} />)
    expect(screen.getByTestId('recipe-log-badge')).toHaveTextContent('Untested')
  })
  it('shows tested, rating and how often it was made', () => {
    render(<RecipeCard recipe={recipe({ kind: 'custom' })} canMake={false} oneAway={false} units="oz" log={log} onRecipeClick={vi.fn()} />)
    expect(screen.getByTestId('recipe-log-badge')).toHaveTextContent('Tested · ★★★★★ · Made 3 times')
  })
  it('shows no badge for a classic you have not made', () => {
    render(<RecipeCard recipe={recipe()} canMake={false} oneAway={false} units="oz" onRecipeClick={vi.fn()} />)
    expect(screen.queryByTestId('recipe-log-badge')).not.toBeInTheDocument()
  })
})

describe('RecipeCard favorite and ingredient links', () => {
  it('the heart toggles the favorite and does not open the recipe', () => {
    const onFav = vi.fn()
    const onOpen = vi.fn()
    render(<RecipeCard recipe={recipe()} canMake={false} oneAway={false} units="oz" onToggleFavorite={onFav} onRecipeClick={onOpen} />)
    fireEvent.click(screen.getByRole('button', { name: 'Add Godfather to favorites' }))
    expect(onFav).toHaveBeenCalled()
    expect(onOpen).not.toHaveBeenCalled()
  })
  it('shows a filled heart for a favorite', () => {
    const log = { recipe_id: 'r1', made_count: 0, last_made_at: null, rating: null, is_favorite: true, want_to_try: false }
    render(<RecipeCard recipe={recipe()} canMake={false} oneAway={false} units="oz" log={log} onToggleFavorite={vi.fn()} onRecipeClick={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'Remove Godfather from favorites' })).toHaveAttribute('aria-pressed', 'true')
  })
  it('an ingredient is a button that reports its type and does not open the recipe', () => {
    const onIng = vi.fn()
    const onOpen = vi.fn()
    render(<RecipeCard recipe={recipe()} canMake={false} oneAway={false} units="oz" onIngredientClick={onIng} onRecipeClick={onOpen} />)
    fireEvent.click(screen.getByRole('button', { name: /Drinks with Angostura/i }))
    expect(onIng).toHaveBeenCalledWith('angostura_aromatic')
    expect(onOpen).not.toHaveBeenCalled()
  })
  it('without handlers the card has no extra buttons', () => {
    render(<RecipeCard recipe={recipe()} canMake={false} oneAway={false} units="oz" onRecipeClick={vi.fn()} />)
    expect(screen.queryByRole('button', { name: /favorites|Drinks with/ })).not.toBeInTheDocument()
  })
})
