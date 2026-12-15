import { test, expect } from '@playwright/test'
import { e2eEnv } from '../support/env'
import { clearCustomRecipes, signedInClient } from '../support/api'
import { IMPORT_REPLY, mockFunction } from '../support/mocks'

test.beforeEach(async () => {
  const a = await signedInClient(e2eEnv().userA)
  await clearCustomRecipes(a.client, a.userId)
})

test('imports from a description, highlights what is missing, saves and opens it', async ({ page }) => {
  await mockFunction(page, 'generate-photo', () => ({ status: 502, json: { error: 'photos are off in tests' } }))
  const calls = await mockFunction(page, 'import-recipe', IMPORT_REPLY)
  await page.goto('/import')
  await page.getByRole('button', { name: /Describe it/ }).click()
  await page.getByLabel('Recipe or description').fill('a cucumber gin gimlet served up')
  await page.getByRole('button', { name: /Import recipe/ }).click()

  await expect(page.getByText('E2E Garden Gimlet')).toBeVisible()
  expect(calls[0]).toMatchObject({ text: 'a cucumber gin gimlet served up' })
  // Retries until the inventory has loaded: gin is owned, only the cucumber syrup is missing.
  await expect(page.locator('[data-missing="true"]')).toHaveCount(1)
  await expect(page.locator('[data-missing="true"]')).toHaveText('Cucumber syrup')

  await page.getByRole('button', { name: 'Save to my recipes' }).click()
  await page.getByRole('link', { name: 'See it in Recipes' }).click()
  await expect(page.getByRole('heading', { name: 'E2E Garden Gimlet', level: 2 })).toBeVisible()
})

test('imports from a link and sends it as https', async ({ page }) => {
  await mockFunction(page, 'generate-photo', () => ({ status: 502, json: { error: 'photos are off in tests' } }))
  const calls = await mockFunction(page, 'import-recipe', IMPORT_REPLY)
  await page.goto('/import')
  await page.getByLabel('Recipe link').fill('www.example.com/gimlet')
  await page.getByRole('button', { name: /Import recipe/ }).click()
  await expect(page.getByText('E2E Garden Gimlet')).toBeVisible()
  expect(calls[0].url).toBe('https://www.example.com/gimlet')
  await expect(page.getByText('From example.com')).toBeVisible()
})

test('a non-https link is refused before anything is sent', async ({ page }) => {
  await mockFunction(page, 'generate-photo', () => ({ status: 502, json: { error: 'photos are off in tests' } }))
  const calls = await mockFunction(page, 'import-recipe', IMPORT_REPLY)
  await page.goto('/import')
  await page.getByLabel('Recipe link').fill('http://example.com/a')
  await page.getByRole('button', { name: /Import recipe/ }).click()
  await expect(page.getByRole('alert')).toContainText('https')
  expect(calls).toHaveLength(0)
})
