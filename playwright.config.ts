import { defineConfig, devices } from '@playwright/test'

// Real settings live in .env.e2e (git-ignored) locally and in GitHub Actions secrets in CI. See e2e/README.md.
try {
  process.loadEnvFile('.env.e2e')
} catch {
  /* no file: rely on the real environment */
}

const url = process.env.E2E_SUPABASE_URL ?? ''
const key = process.env.E2E_SUPABASE_ANON_KEY ?? ''
const hasBackend = Boolean(url && key && process.env.E2E_USER_EMAIL && process.env.E2E_USER_PASSWORD && process.env.E2E_USER2_EMAIL && process.env.E2E_USER2_PASSWORD)

// Never the dev server on 5173: that one is usually pointed at the real project.
const PORT = 5174
const baseURL = `http://localhost:${PORT}`
const AUTH_A = 'e2e/.auth/user-a.json'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false, // the signed-in tests share one test account's data
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : [['list']],
  use: { baseURL, trace: 'on-first-retry', screenshot: 'only-on-failure' },

  projects: [
    // Needs no backend: pages that must work signed out.
    { name: 'public', testDir: './e2e/public', use: { ...devices['Desktop Chrome'] } },
    ...(hasBackend
      ? [
          { name: 'setup', testDir: './e2e/app', testMatch: /setup\.ts/, use: { ...devices['Desktop Chrome'] } },
          {
            name: 'desktop',
            testDir: './e2e/app',
            testMatch: /\.spec\.ts/,
            dependencies: ['setup'],
            use: { ...devices['Desktop Chrome'], storageState: AUTH_A },
          },
          {
            name: 'mobile',
            testDir: './e2e/app',
            testMatch: /\.spec\.ts/,
            dependencies: ['setup'],
            use: { ...devices['Pixel 5'], storageState: AUTH_A },
          },
        ]
      : []),
  ],

  webServer: {
    command: `npx vite --port ${PORT} --strictPort`,
    url: baseURL,
    reuseExistingServer: false,
    timeout: 60_000,
    // Process env wins over .env.local, so the app talks to the TEST project (or a harmless placeholder).
    env: {
      VITE_SUPABASE_URL: url || 'https://e2e-placeholder.supabase.co',
      VITE_SUPABASE_ANON_KEY: key || 'e2e-placeholder-anon-key',
    },
  },
})
