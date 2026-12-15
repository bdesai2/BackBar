import { test, expect } from '@playwright/test'
import { e2eEnv } from '../support/env'
import { signedInClient } from '../support/api'

test('marking a drink as made and rating it is remembered', async ({ page }) => {
  // Runs once per browser project (and per retry), so start from a clean history each time.
  const a = await signedInClient(e2eEnv().userA)
  await a.client.from('recipe_log').delete().eq('user_id', a.userId)

  await page.goto('/recipes')
  const heading = page.getByRole('heading', { name: 'Negroni', level: 3, exact: true })
  const card = page.locator('.card', { has: heading })
  await card.getByRole('button', { name: 'View Recipe' }).click()
  await page.getByRole('button', { name: /I Made This/ }).click()
  await expect(page.getByTestId('recipe-log')).toContainText('Made once')
  await page.getByRole('button', { name: '4 stars', exact: true }).click()
  await expect(page.getByRole('button', { name: '4 stars', exact: true })).toHaveAttribute('aria-pressed', 'true')

  // Still there after a reload, on the card.
  await page.reload()
  await expect(card.getByTestId('recipe-log-badge')).toContainText('Made once')
})
