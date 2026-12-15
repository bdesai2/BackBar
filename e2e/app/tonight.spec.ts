import { test, expect } from '@playwright/test'

test('the home page leads to a Tonight pick and shows your taste', async ({ page }) => {
  await page.goto('/dashboard')
  await page.getByTestId('tonight-banner').click()
  await expect(page).toHaveURL(/\/tonight$/)
  await expect(page.getByRole('heading', { name: /What should I make tonight/ })).toBeVisible()
  // Either a pick (with a reason) or the "nothing yet" message, depending on what the test bar holds.
  await expect(page.getByTestId('tonight-pick').or(page.getByTestId('tonight-empty'))).toBeVisible()
  await expect(page.getByTestId('taste-profile')).toBeVisible()
  await page.getByRole('button', { name: 'Non-alcoholic' }).click()
  await expect(page.getByRole('button', { name: 'Non-alcoholic' })).toHaveAttribute('aria-pressed', 'true')
})
