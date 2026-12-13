import '@testing-library/jest-dom'
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { Header } from './Header'

const mocks = vi.hoisted(() => ({ user: null as null | { email: string } }))
vi.mock('../contexts/AuthContext', () => ({ useAuth: () => ({ user: mocks.user, signOut: vi.fn() }) }))
const go = () => render(<MemoryRouter><Header /></MemoryRouter>)

describe('Header', () => {
  it('puts Add recipe and Create recipe just before Logout when signed in', () => {
    mocks.user = { email: 'a@b.co' }
    go()
    const add = screen.getByRole('link', { name: /Add recipe/ })
    const create = screen.getByRole('link', { name: /Create recipe/ })
    const logout = screen.getByRole('button', { name: 'Logout' })
    expect(add).toHaveAttribute('href', '/import')
    expect(create).toHaveAttribute('href', '/create')
    expect(add.compareDocumentPosition(create) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(create.compareDocumentPosition(logout) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })
  it('shows neither when signed out', () => {
    mocks.user = null
    go()
    expect(screen.queryByRole('link', { name: /Add recipe/ })).not.toBeInTheDocument()
  })
})
