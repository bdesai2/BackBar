import { test, expect } from '@playwright/test'
import { e2eEnv } from '../support/env'
import { signedInClient } from '../support/api'

test.beforeEach(async () => {
  const a = await signedInClient(e2eEnv().userA)
  await a.client.from('recipe_log').delete().eq('user_id', a.userId)
})

test('favorite a drink, then filter to your favorites', async ({ page }) => {
  await page.goto('/recipes')
  await page.getByRole('button', { name: 'Add Negroni to favorites' }).click()
  await expect(page.getByRole('button', { name: 'Remove Negroni from favorites' })).toBeVisible()

  await page.getByRole('button', { name: 'Favorites', exact: true }).click()
  await expect(page).toHaveURL(/mine=favorites/)
  await expect(page.getByRole('heading', { name: 'Negroni', level: 3, exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { level: 3 })).toHaveCount(1)

  // Survives a reload (saved in the database, and the filter is in the address).
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Negroni', level: 3, exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { level: 3 })).toHaveCount(1)
})

test('click an ingredient to see the other drinks that use it', async ({ page }) => {
  await page.goto('/recipes')
  const card = page.locator('.card', { has: page.getByRole('heading', { name: 'Negroni', level: 3, exact: true }) })
  await card.getByRole('button', { name: 'Drinks with Campari' }).click()
  await expect(page).toHaveURL(/ingredient=campari/)
  await expect(page.getByTestId('ingredient-filter')).toContainText('Drinks with Campari')
  await expect(page.getByRole('heading', { name: 'Negroni', level: 3, exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Dry Martini', level: 3 })).toHaveCount(0)

  await page.getByRole('button', { name: 'Clear ingredient filter' }).click()
  await expect(page).not.toHaveURL(/ingredient=/)
})
