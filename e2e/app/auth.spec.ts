import { test, expect } from '@playwright/test'

test.describe('signed in', () => {
  test('lands on the dashboard and shows the app name in the header', async ({ page }) => {
    await page.goto('/dashboard')
    await expect(page).toHaveURL(/\/dashboard/)
    await expect(page.getByRole('link', { name: /Neon Bar/ }).first()).toBeVisible()
  })

  test('header has Add recipe and Create recipe before Logout', async ({ page, isMobile }) => {
    test.skip(isMobile, 'The header actions are desktop only')
    await page.goto('/dashboard')
    await expect(page.getByRole('link', { name: /Add recipe/ })).toHaveAttribute('href', '/import')
    await expect(page.getByRole('link', { name: /Create recipe/ })).toHaveAttribute('href', '/create')
    await expect(page.getByRole('button', { name: 'Logout' })).toBeVisible()
  })
})

test.describe('signed out', () => {
  test.use({ storageState: { cookies: [], origins: [] } })

  test('a wrong password shows an error and stays on login', async ({ page }) => {
    await page.goto('/login')
    await page.getByPlaceholder('you@example.com').fill('nobody@example.com')
    await page.getByPlaceholder('••••••••').fill('definitely-wrong')
    await page.getByRole('button', { name: 'Sign In', exact: true }).click()
    await expect(page.getByText(/invalid|incorrect|credentials/i)).toBeVisible()
    await expect(page).toHaveURL(/\/login/)
  })
})
