import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ScanPage } from './ScanPage'
import type { Product } from '../lib/matching'
import type { ScannedBottle } from '../lib/scan'

const mocks = vi.hoisted(() => ({
  addScanned: vi.fn(),
  scanBottles: vi.fn(),
  navigate: vi.fn(),
  inventory: { items: [] as any[], catalog: [] as any[] },
}))

vi.mock('../hooks/useInventory', () => ({
  useInventory: () => ({ ...mocks.inventory, addScanned: mocks.addScanned }),
}))
vi.mock('../lib/scanApi', () => ({
  prepareImage: vi.fn().mockResolvedValue({ data: 'abc', mediaType: 'image/jpeg' }),
  scanBottles: mocks.scanBottles,
}))
vi.mock('../contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 'u1', email: 'a@b.c' } }) }))
vi.mock('../components/Header', () => ({ Header: () => null }))
vi.mock('react-router-dom', async (orig) => ({ ...(await orig<typeof import('react-router-dom')>()), useNavigate: () => mocks.navigate }))

const amaretto: Product = {
  id: 'p1', created_at: '', brand: 'Mr. Stacks', name: 'Amaretto', generic_type: 'amaretto',
  category: 'liqueur', abv: 15, upc: null, confirmed: true,
}

const confident: ScannedBottle = {
  brand: 'Mr. Stacks', name: 'Amaretto', generic_type: 'amaretto', category: 'liqueur', abv: 15, confidence: 0.95, notes: '',
}
const unsure: ScannedBottle = {
  brand: 'Cointreau', name: '', generic_type: 'triple_sec', category: 'liqueur', abv: null, confidence: 0.4, notes: 'Label partly hidden',
}

const pickPhoto = async () => {
  render(<MemoryRouter><ScanPage /></MemoryRouter>)
  const file = new File(['x'], 'bottles.jpg', { type: 'image/jpeg' })
  fireEvent.change(screen.getByTestId('photo-input'), { target: { files: [file] } })
  await screen.findByText(/found \d+ bottle/i)
}

describe('ScanPage confirm screen', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    URL.createObjectURL = vi.fn(() => 'blob:x')
    URL.revokeObjectURL = vi.fn()
    mocks.inventory = { items: [], catalog: [amaretto] }
    mocks.addScanned.mockResolvedValue(null)
  })

  it('pre-selects confident bottles and leaves uncertain ones unticked and flagged', async () => {
    mocks.scanBottles.mockResolvedValue([confident, unsure])
    await pickPhoto()

    expect((screen.getByLabelText('Include bottle 1') as HTMLInputElement).checked).toBe(true)
    const second = screen.getByLabelText('Include bottle 2') as HTMLInputElement
    expect(second.checked).toBe(false)
    expect(second.disabled).toBe(true) // name is missing, so it can't be included yet
    expect(screen.getByText(/needs review · 40%/i)).toBeTruthy()
    expect(screen.getByText(/label partly hidden/i)).toBeTruthy()
  })

  it('lets the user fix an uncertain bottle, then saves catalog matches by id and new ones as products', async () => {
    mocks.scanBottles.mockResolvedValue([confident, unsure])
    await pickPhoto()

    fireEvent.change(screen.getAllByPlaceholderText('Name')[1], { target: { value: 'Orange Liqueur' } })
    fireEvent.click(screen.getByLabelText('Include bottle 2'))
    fireEvent.click(screen.getByRole('button', { name: /add 2 bottles/i }))

    await waitFor(() => expect(mocks.addScanned).toHaveBeenCalled())
    expect(mocks.addScanned).toHaveBeenCalledWith([
      { productId: 'p1' },
      { newProduct: { brand: 'Cointreau', name: 'Orange Liqueur', generic_type: 'triple_sec', category: 'liqueur', abv: null } },
    ])
    expect(mocks.navigate).toHaveBeenCalledWith('/inventory')
  })

  it('skips bottles already in the inventory', async () => {
    mocks.inventory = { items: [{ product_id: 'p1' }], catalog: [amaretto] }
    mocks.scanBottles.mockResolvedValue([confident])
    await pickPhoto()

    expect(screen.getByText(/already in your bar/i)).toBeTruthy()
    expect((screen.getByLabelText('Include bottle 1') as HTMLInputElement).disabled).toBe(true)
  })

  it('shows the error from the scan function', async () => {
    mocks.scanBottles.mockRejectedValue(new Error('Scan is busy. Try again in a minute.'))
    render(<MemoryRouter><ScanPage /></MemoryRouter>)
    fireEvent.change(screen.getByTestId('photo-input'), { target: { files: [new File(['x'], 'a.jpg', { type: 'image/jpeg' })] } })
    expect(await screen.findByText(/scan is busy/i)).toBeTruthy()
  })
})
