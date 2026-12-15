import { test, expect } from '@playwright/test'
import { e2eEnv } from '../support/env'
import { clearCustomRecipes, signedInClient } from '../support/api'
import { CREATE_REPLY, MOCKTAIL_REPLY, mockFunction } from '../support/mocks'

test.beforeEach(async () => {
  const a = await signedInClient(e2eEnv().userA)
  await clearCustomRecipes(a.client, a.userId)
})

test('creates three drinks, saves the dream one and opens it from Recipes', async ({ page }) => {
  await mockFunction(page, 'generate-photo', () => ({ status: 502, json: { error: 'photos are off in tests' } }))
  const calls = await mockFunction(page, 'create-drink', CREATE_REPLY)
  await page.goto('/create')
  await page.getByLabel(/tell us more/i).fill('A cozy night in')
  await page.getByRole('button', { name: /Create a drink/ }).click()

  await expect(page.getByText('E2E Copper Hour')).toBeVisible()
  await expect(page.getByText('E2E Ember Hour')).toBeVisible()
  await expect(page.getByText('E2E Smoke Signal')).toBeVisible()
  await expect(page.getByText(/One bottle away: add Sweet vermouth/)).toBeVisible()
  await expect(page.getByText(/You'd need: Mezcal/)).toBeVisible()
  expect(calls).toHaveLength(1)
  expect(calls[0].mood.notes).toBe('A cozy night in')
  expect(calls[0].owned_types.sort()).toEqual(['campari', 'gin'])

  const dream = page.getByTestId('drink-panel').nth(2)
  await dream.getByRole('button', { name: 'Save to my recipes' }).click()
  await expect(dream.getByText('✓ Saved to your recipes')).toBeVisible()
  await dream.getByRole('link', { name: 'See it in Recipes' }).click()
  await expect(page).toHaveURL(/\/recipes/)
  await expect(page.getByRole('heading', { name: 'E2E Smoke Signal', level: 2 })).toBeVisible()
})

test('saving the same drink twice says so', async ({ page }) => {
  await mockFunction(page, 'generate-photo', () => ({ status: 502, json: { error: 'photos are off in tests' } }))
  await mockFunction(page, 'create-drink', CREATE_REPLY)
  await page.goto('/create')
  await page.getByRole('button', { name: /Create a drink/ }).click()
  const main = page.getByTestId('drink-panel').first()
  await main.getByRole('button', { name: 'Save to my recipes' }).click()
  await expect(main.getByText('✓ Saved to your recipes')).toBeVisible()
  // Generate again: the same drink comes back, and saving it again is refused.
  await page.getByRole('button', { name: /Try another/ }).click()
  await page.getByTestId('drink-panel').first().getByRole('button', { name: 'Save to my recipes' }).click()
  await expect(page.getByText('You already saved this drink.')).toBeVisible()
})

test('No alcohol asks for a mocktail, hides the base spirit and sends no spirits', async ({ page }) => {
  await mockFunction(page, 'generate-photo', () => ({ status: 502, json: { error: 'photos are off in tests' } }))
  const calls = await mockFunction(page, 'create-drink', MOCKTAIL_REPLY)
  await page.goto('/create')
  await expect(page.getByLabel('Base spirit')).toBeVisible()
  await page.getByRole('button', { name: 'No alcohol' }).click()
  await expect(page.getByLabel('Base spirit')).toHaveCount(0)
  await page.getByRole('button', { name: /Create a drink/ }).click()
  await expect(page.getByText('E2E Honey Mint Cooler')).toBeVisible()
  expect(calls[0].mood.strength).toBe('none')
  expect(calls[0].owned_types).not.toContain('gin')
  expect(calls[0].owned_types).not.toContain('campari')
})

test('a service error is shown, not swallowed', async ({ page }) => {
  await mockFunction(page, 'generate-photo', () => ({ status: 502, json: { error: 'photos are off in tests' } }))
  await mockFunction(page, 'create-drink', () => ({ status: 429, json: { error: 'Drink creation is busy. Try again in a minute.' } }))
  await page.goto('/create')
  await page.getByRole('button', { name: /Create a drink/ }).click()
  await expect(page.getByRole('alert')).toContainText(/busy|try again/i)
})
