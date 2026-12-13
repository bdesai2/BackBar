import '@testing-library/jest-dom'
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
    fireEvent.change(screen.getByPlaceholderText(/search any liquor/i), { target: { value: 'mr stacks amaretto' } })
    fireEvent.click(screen.getAllByRole('button', { name: 'Add' })[0])
    expect(hook.value.addProduct).toHaveBeenCalledWith('p1')
  })

  it('hides products the user already owns from search results', () => {
    hook.value = { ...base(), items: [{ id: 'i1', product_id: 'p1', fill_level: 'full', product: amaretto }] }
    renderPage()
    fireEvent.change(screen.getByPlaceholderText(/search any liquor/i), { target: { value: 'mr stacks' } })
    expect(screen.getByText(/no matches/i)).toBeTruthy()
  })

  it('adds a juice with one tap, creating a Mixer product', () => {
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Orange juice' }))
    expect(hook.value.createAndAdd).toHaveBeenCalledWith({
      brand: 'Mixer', name: 'Orange juice', generic_type: 'orange_juice', category: 'other', abv: 0,
    })
  })

  it('removes an owned soda with a second tap and groups it under Juices, sodas, coffee & tea', () => {
    const soda = { ...amaretto, id: 'p2', brand: 'Mixer', name: 'Club soda', generic_type: 'club_soda', category: 'other' as const, abv: 0 }
    hook.value = { ...base(), items: [{ id: 'i2', product_id: 'p2', fill_level: 'full', product: soda }] }
    renderPage()
    expect(screen.getByRole('button', { name: 'Soda water' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('heading', { name: 'Juices, sodas, coffee & tea' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Soda water' }))
    expect(hook.value.remove).toHaveBeenCalledWith('i2')
  })

  it('finds a brand that is not in the catalog and creates it on Add', () => {
    renderPage()
    fireEvent.change(screen.getByPlaceholderText(/search any liquor/i), { target: { value: 'tanqueray' } })
    fireEvent.click(screen.getAllByRole('button', { name: 'Add' })[0])
    expect(hook.value.addProduct).not.toHaveBeenCalled()
    expect(hook.value.createAndAdd).toHaveBeenCalledWith(
      expect.objectContaining({ brand: 'Tanqueray', generic_type: 'gin', category: 'spirit' })
    )
  })

  it('lets you add a generic type without naming a brand', () => {
    renderPage()
    fireEvent.change(screen.getByPlaceholderText(/search any liquor/i), { target: { value: 'tequila' } })
    expect(screen.getAllByText(/any brand/i).length).toBeGreaterThan(0)
  })
})
