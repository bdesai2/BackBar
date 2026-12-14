import { test, expect } from '@playwright/test'

// User A owns gin and campari: sweet vermouth finishes a Negroni.
test('Shopping list shows mini cards for what a bottle unlocks, and opens the recipe', async ({ page }) => {
  await page.goto('/shopping')
  const item = page.locator('li.card', { has: page.getByRole('heading', { name: 'Sweet vermouth' }) })
  await expect(item).toBeVisible()
  await item.getByText('See the drinks').click()
  const cards = item.getByTestId('unlock-cards')
  await expect(cards.getByRole('button', { name: 'Open Negroni' })).toBeVisible()
  await cards.getByRole('button', { name: 'Open Negroni' }).click()
  await expect(page.getByRole('heading', { name: 'Negroni', level: 2, exact: true })).toBeVisible()
})
