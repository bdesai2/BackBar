import '@testing-library/jest-dom'
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { BottomNav } from './BottomNav'

const at = (url: string) => render(<MemoryRouter initialEntries={[url]}><BottomNav /></MemoryRouter>)

describe('BottomNav', () => {
  it('shows the six destinations with links', () => {
    at('/inventory')
    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect(nav.querySelectorAll('a')).toHaveLength(6)
    for (const [label, href] of [
      ['Recipes', '/recipes'], ['Inventory', '/inventory'], ['Can make', '/recipes?status=canMake'],
      ['Scan', '/scan'], ['Shopping', '/shopping'], ['Settings', '/settings'],
    ]) expect(screen.getByRole('link', { name: new RegExp(label) })).toHaveAttribute('href', href)
  })
  it('marks the current tab', () => {
    at('/scan')
    expect(screen.getByRole('link', { name: /Scan/ })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: /Recipes/ })).not.toHaveAttribute('aria-current')
  })
  it('distinguishes Recipes from Can make', () => {
    at('/recipes?status=canMake')
    expect(screen.getByRole('link', { name: /Can make/ })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: /Recipes/ })).not.toHaveAttribute('aria-current')
  })
})
