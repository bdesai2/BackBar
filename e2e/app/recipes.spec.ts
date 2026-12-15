import { test, expect } from '@playwright/test'

// Test user A owns gin and campari, so a Negroni is one bottle (sweet vermouth) away.
test('the Recipes page shows the Negroni as one bottle away and opens it', async ({ page }) => {
  await page.goto('/recipes')
  const card = page.locator('.card', { has: page.getByRole('heading', { name: 'Negroni', level: 3, exact: true }) })
  await expect(card).toBeVisible()
  await expect(card).toContainText('1 Away')
  await card.getByRole('button', { name: 'View Recipe' }).click()
  await expect(page.getByRole('heading', { name: 'Negroni', level: 2, exact: true })).toBeVisible()
})

test('the strength filter narrows the list', async ({ page }) => {
  await page.goto('/recipes')
  const negroni = page.getByRole('heading', { name: 'Negroni', level: 3, exact: true })
  await expect(negroni).toBeVisible()
  await page.getByRole('button', { name: 'Non-alcoholic', exact: true }).click()
  await expect(negroni).toHaveCount(0)
})
