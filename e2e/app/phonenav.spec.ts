import { test, expect } from '@playwright/test'

test('Add a recipe and Create a drink are reachable on every screen size', async ({ page }, info) => {
  await page.goto('/recipes')
  const plus = page.getByRole('button', { name: 'Add or create' })

  if (info.project.name === 'mobile') {
    await expect(page.getByRole('link', { name: /Add recipe/ })).toBeHidden() // header buttons are desktop-only
    await plus.click()
    await page.getByRole('link', { name: /Create a drink/ }).click()
    await expect(page).toHaveURL(/\/create$/)
    await expect(page.getByRole('heading', { name: /Create a drink/ })).toBeVisible()
    await expect(plus).toHaveCount(0) // not shown on the page itself

    await page.goto('/inventory')
    await page.getByRole('button', { name: 'Add or create' }).click()
    await page.getByRole('link', { name: /Add a recipe/ }).click()
    await expect(page).toHaveURL(/\/import$/)
  } else {
    await expect(plus).toBeHidden() // desktop uses the header buttons
    await page.getByRole('link', { name: /Add recipe/ }).click()
    await expect(page).toHaveURL(/\/import$/)
  }
})
