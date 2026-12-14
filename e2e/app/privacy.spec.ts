import { test, expect } from '@playwright/test'
import { e2eEnv } from '../support/env'
import { clearCustomRecipes, signedInClient } from '../support/api'

// These talk to the database as two real users, the same way the app does, so they prove the row-level security rules.
const row = (userId: string, name: string, kind = 'custom') => ({
  user_id: userId, name, kind, spec_hash: `e2e-${name}-${Date.now()}`, specs: { serves: '1' },
  glass: 'coupe', garnish: null, steps: ['Shake.'], note: null, tested: false, source: 'e2e',
})

test.describe('recipe privacy', () => {
  test('another user cannot see, change or add to my private recipe', async () => {
    const env = e2eEnv()
    const a = await signedInClient(env.userA)
    const b = await signedInClient(env.userB)
    await clearCustomRecipes(a.client, a.userId)

    const made = await a.client.from('recipes').insert(row(a.userId, 'E2E Private Drink')).select('id').single()
    expect(made.error).toBeNull()
    const id = made.data!.id

    const mine = await a.client.from('recipes').select('id').eq('id', id)
    expect(mine.data).toHaveLength(1)

    const theirs = await b.client.from('recipes').select('id').eq('id', id)
    expect(theirs.error).toBeNull()
    expect(theirs.data).toHaveLength(0)

    const edit = await b.client.from('recipes').update({ name: 'Hacked' }).eq('id', id).select('id')
    expect(edit.data ?? []).toHaveLength(0)

    const sneak = await b.client.from('recipe_ingredients').insert({ recipe_id: id, generic_type: 'gin', amount: 1, unit: 'oz', optional: false })
    expect(sneak.error).not.toBeNull()

    const still = await a.client.from('recipes').select('name').eq('id', id).single()
    expect(still.data?.name).toBe('E2E Private Drink')
    await clearCustomRecipes(a.client, a.userId)
  })

  test('users cannot publish a recipe as a shared kind', async () => {
    const a = await signedInClient(e2eEnv().userA)
    for (const kind of ['classic', 'modern', 'twist', 'mocktail']) {
      const res = await a.client.from('recipes').insert(row(a.userId, `E2E Fake ${kind}`, kind))
      expect(res.error, `inserting kind ${kind} should be refused`).not.toBeNull()
    }
    const ownerless = await a.client.from('recipes').insert({ ...row(a.userId, 'E2E Ownerless'), user_id: null })
    expect(ownerless.error).not.toBeNull()
  })

  test('users cannot edit a shared classic recipe', async () => {
    const a = await signedInClient(e2eEnv().userA)
    const before = await a.client.from('recipes').select('id, name').eq('name', 'Negroni').eq('kind', 'classic').single()
    expect(before.data).not.toBeNull()
    const edit = await a.client.from('recipes').update({ name: 'Hacked Negroni' }).eq('id', before.data!.id).select('id')
    expect(edit.data ?? []).toHaveLength(0)
    const after = await a.client.from('recipes').select('name').eq('id', before.data!.id).single()
    expect(after.data?.name).toBe('Negroni')
  })
})
