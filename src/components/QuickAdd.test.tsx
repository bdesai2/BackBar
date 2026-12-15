import '@testing-library/jest-dom'
import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom'
import { QuickAdd } from './QuickAdd'

function Where() {
  return <p data-testid="where">{useLocation().pathname}</p>
}
const at = (url: string) =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <QuickAdd />
      <Routes>
        <Route path="*" element={<Where />} />
      </Routes>
    </MemoryRouter>
  )

describe('QuickAdd', () => {
  it('starts closed with a plus button', () => {
    at('/recipes')
    expect(screen.getByRole('button', { name: 'Add or create' })).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('link', { name: /Add a recipe/ })).not.toBeInTheDocument()
  })
  it('opens to links for adding and creating', () => {
    at('/recipes')
    fireEvent.click(screen.getByRole('button', { name: 'Add or create' }))
    expect(screen.getByRole('link', { name: /Add a recipe/ })).toHaveAttribute('href', '/import')
    expect(screen.getByRole('link', { name: /Create a drink/ })).toHaveAttribute('href', '/create')
    expect(screen.getByRole('button', { name: 'Close add menu' })).toHaveAttribute('aria-expanded', 'true')
  })
  it('closes on Escape, on an outside tap, and after choosing a link', () => {
    at('/recipes')
    const open = () => fireEvent.click(screen.getByRole('button', { name: 'Add or create' }))
    open()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('link', { name: /Add a recipe/ })).not.toBeInTheDocument()
    open()
    fireEvent.mouseDown(document.body)
    expect(screen.queryByRole('link', { name: /Add a recipe/ })).not.toBeInTheDocument()
    open()
    fireEvent.click(screen.getByRole('link', { name: /Add a recipe/ }))
    expect(screen.getByTestId('where')).toHaveTextContent('/import')
  })
  it('is not shown on the add and create pages themselves', () => {
    at('/create')
    expect(screen.queryByRole('button', { name: /Add or create|Close add menu/ })).not.toBeInTheDocument()
  })
})
