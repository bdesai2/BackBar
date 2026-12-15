import '@testing-library/jest-dom'
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { DashboardPage } from './DashboardPage'

vi.mock('../contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 'u1', email: 'a@b.c' }, signOut: vi.fn() }) }))

const renderPage = () => render(<MemoryRouter><DashboardPage /></MemoryRouter>)

describe('DashboardPage', () => {
  it('has six linked tiles, each with neon artwork', () => {
    renderPage()
    const tiles = screen.getAllByTestId('home-tile')
    expect(tiles).toHaveLength(6)
    for (const t of tiles) {
      expect(t).toHaveAttribute('href')
      expect(t.querySelector('svg')).not.toBeNull()
    }
  })
  it('offers tonight\'s pick above the tiles', () => {
    renderPage()
    expect(screen.getByTestId('tonight-banner')).toHaveAttribute('href', '/tonight')
  })
  it('the Neon Bar logo links to the home page', () => {
    renderPage()
    expect(screen.getByRole('link', { name: /go to home/i })).toHaveAttribute('href', '/dashboard')
  })
})
