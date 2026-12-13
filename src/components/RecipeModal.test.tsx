import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { RecipeModal } from './RecipeModal'
import type { RecipeWithIngredients } from '../lib/matching'

const recipe = (ingredients: object[]) =>
  ({ id: 'r1', name: 'Dry Martini', kind: 'classic', glass: 'martini', garnish: null, image_path: null, steps: [], ingredients }) as unknown as RecipeWithIngredients

describe('RecipeModal', () => {
  it('shows estimated strength and calories', () => {
    render(
      <RecipeModal
        recipe={recipe([
          { generic_type: 'gin', amount: 2.5, unit: 'oz', optional: false },
          { generic_type: 'dry_vermouth', amount: 0.5, unit: 'oz', optional: false },
        ])}
        canMake={false}
        units="oz"
        onClose={vi.fn()}
      />
    )
    const stats = screen.getByTestId('recipe-stats')
    expect(stats).toHaveTextContent(/Strong/)
    expect(stats).toHaveTextContent(/~\d+% ABV/)
    expect(stats).toHaveTextContent(/~\d+ kcal/)
  })
  it('omits ABV for a non-alcoholic drink', () => {
    render(
      <RecipeModal
        recipe={recipe([{ generic_type: 'cranberry_juice', amount: 3, unit: 'oz', optional: false }])}
        canMake
        units="oz"
        onClose={vi.fn()}
      />
    )
    expect(screen.getByTestId('recipe-stats')).toHaveTextContent('Non-alcoholic')
    expect(screen.getByTestId('recipe-stats')).not.toHaveTextContent('ABV')
  })
})
