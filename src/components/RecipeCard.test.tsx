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
})
