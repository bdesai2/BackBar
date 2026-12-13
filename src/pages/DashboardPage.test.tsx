import '@testing-library/jest-dom'
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { DashboardPage } from './DashboardPage'

vi.mock('../contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 'u1', email: 'a@b.c' }, signOut: vi.fn() }) }))

const renderPage = () => render(<MemoryRouter><DashboardPage /></MemoryRouter>)

describe('DashboardPage', () => {
  it('has six linked tiles, each with a background photo', () => {
    renderPage()
    const tiles = screen.getAllByTestId('home-tile')
    expect(tiles).toHaveLength(6)
    for (const t of tiles) {
      expect(t).toHaveAttribute('href')
      expect(t.querySelector('[style*="background-image"]')).not.toBeNull()
    }
  })
  it('the Home Bar logo links to the home page', () => {
    renderPage()
    expect(screen.getByRole('link', { name: /go to home/i })).toHaveAttribute('href', '/dashboard')
  })
})
