import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { InventoryPage } from './InventoryPage'
import type { Product } from '../lib/matching'

const hook = vi.hoisted(() => ({ value: {} as any }))

vi.mock('../hooks/useInventory', () => ({ useInventory: () => hook.value }))
vi.mock('../contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 'u1', email: 'a@b.c' } }) }))
vi.mock('../components/Header', () => ({ Header: () => null }))

const amaretto: Product = {
  id: 'p1', created_at: '', brand: 'Mr. Stacks', name: 'Amaretto', generic_type: 'amaretto',
  category: 'liqueur', abv: 15, upc: null, confirmed: true,
}

const base = () => ({
  items: [], catalog: [amaretto], loading: false, error: null,
  addProduct: vi.fn().mockResolvedValue(null), createAndAdd: vi.fn().mockResolvedValue(null),
  remove: vi.fn().mockResolvedValue(null), setFill: vi.fn().mockResolvedValue(null),
  importStarterBar: vi.fn().mockResolvedValue(null),
})

const renderPage = () => render(<MemoryRouter><InventoryPage /></MemoryRouter>)

describe('InventoryPage', () => {
  beforeEach(() => { hook.value = base() })

  it('offers a starter-bar import when the inventory is empty', () => {
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: /import the starter bar \(1 bottles\)/i }))
    expect(hook.value.importStarterBar).toHaveBeenCalled()
  })

  it('searches the catalog and adds the chosen product', () => {
    renderPage()
    fireEvent.change(screen.getByPlaceholderText(/search the catalog/i), { target: { value: 'amaretto' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))
    expect(hook.value.addProduct).toHaveBeenCalledWith('p1')
  })

  it('hides products the user already owns from search results', () => {
    hook.value = { ...base(), items: [{ id: 'i1', product_id: 'p1', fill_level: 'full', product: amaretto }] }
    renderPage()
    fireEvent.change(screen.getByPlaceholderText(/search the catalog/i), { target: { value: 'amaretto' } })
    expect(screen.getByText(/no matches in the catalog/i)).toBeTruthy()
  })
})
