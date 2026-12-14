import { test, expect } from '@playwright/test'

test('the login page is branded Neon Bar', async ({ page }) => {
  await page.goto('/login')
  await expect(page).toHaveTitle('Neon Bar')
  await expect(page.getByRole('heading', { name: /Neon Bar/ })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Sign In', exact: true })).toBeVisible()
})

test('signed-out visitors are sent to the login page', async ({ page }) => {
  for (const path of ['/recipes', '/create', '/import', '/shopping', '/inventory']) {
    await page.goto(path)
    await expect(page).toHaveURL(/\/login/)
  }
})

test('the sign-up page is reachable from login', async ({ page }) => {
  await page.goto('/login')
  await page.getByRole('link', { name: /sign up/i }).click()
  await expect(page).toHaveURL(/\/signup/)
})
