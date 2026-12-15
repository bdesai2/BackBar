import { test as setup, expect } from '@playwright/test'
import { e2eEnv } from '../support/env'
import { clearCustomRecipes, setInventory, signedInClient } from '../support/api'

const AUTH_A = 'e2e/.auth/user-a.json'

/** Known starting state for every run: user A owns gin and campari and has no custom recipes. Then sign in through the real form. */
setup('prepare test data and sign in as user A', async ({ page }) => {
  const env = e2eEnv()
  const a = await signedInClient(env.userA)
  await clearCustomRecipes(a.client, a.userId)
  await a.client.from('recipe_log').delete().eq('user_id', a.userId)
  await setInventory(a.client, a.userId, ['gin', 'campari'])

  const b = await signedInClient(env.userB)
  await clearCustomRecipes(b.client, b.userId)
  await b.client.from('recipe_log').delete().eq('user_id', b.userId)
  await setInventory(b.client, b.userId, ['gin'])

  await page.goto('/login')
  await page.getByPlaceholder('you@example.com').fill(env.userA.email)
  await page.getByPlaceholder('••••••••').fill(env.userA.password)
  await page.getByRole('button', { name: 'Sign In', exact: true }).click()
  await expect(page).toHaveURL(/\/dashboard/)
  await page.context().storageState({ path: AUTH_A })
})
