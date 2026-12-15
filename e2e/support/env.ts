/** Test-project settings. Refuses to run against the production project. */
const PRODUCTION_REF = 'eyuwcfbilhhxwjfjaxvs'

function need(name: string): string {
  const v = process.env[name]
  if (!v) throw new Error(`Missing ${name}. See e2e/README.md.`)
  return v
}

export function e2eEnv() {
  const url = need('E2E_SUPABASE_URL')
  if (url.includes(PRODUCTION_REF)) {
    throw new Error('E2E_SUPABASE_URL points at the production project. Use a separate test project.')
  }
  return {
    url,
    anonKey: need('E2E_SUPABASE_ANON_KEY'),
    userA: { email: need('E2E_USER_EMAIL'), password: need('E2E_USER_PASSWORD') },
    userB: { email: need('E2E_USER2_EMAIL'), password: need('E2E_USER2_PASSWORD') },
  }
}
