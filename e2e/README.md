# End-to-end tests

Real browser (Playwright) against the real app and a **separate Supabase test project**. Never production.

## What runs where
| Project | Needs a backend? | What it covers |
|---|---|---|
| `public` | no | login page, signed-out redirects, sign-up link |
| `setup` | yes | resets the test users' data, signs in user A through the real form |
| `desktop`, `mobile` (Pixel 5) | yes | recipes, create a drink, import a recipe, shopping list, header, privacy |

`public` runs on a fresh clone with no setup: `npm run test:e2e -- --project=public`.

The AI functions (`create-drink`, `import-recipe`, `scan-bottles`) are **mocked in the browser**, so tests are free and repeatable. Check the real model by hand now and then.

## One-time setup
1. Create a Supabase project just for tests.
2. Apply the migrations: `npx supabase link --project-ref <test-ref>` then `npx supabase db push`.
3. Auth settings: allow email sign-up and turn **off** "Confirm email" (or create the two users by hand, auto-confirmed).
4. `cp .env.e2e.example .env.e2e` and fill it in.
5. `npx playwright install chromium`

## Run
```
npm run test:e2e                 # everything
npm run test:e2e -- --project=desktop
npm run test:e2e:ui              # Playwright's UI mode
npx playwright show-report       # after a failure
```
The app is served on port 5174 with the test project's settings, never your normal dev server.

## Safety
- `E2E_SUPABASE_URL` pointing at the production project is refused.
- Each run starts by clearing the two test users' custom recipes and resetting their bars (user A: gin + campari, user B: gin).

## CI
`.github/workflows/e2e.yml` runs this when the repository secrets `E2E_SUPABASE_URL`, `E2E_SUPABASE_ANON_KEY`, `E2E_USER_EMAIL`, `E2E_USER_PASSWORD`, `E2E_USER2_EMAIL` and `E2E_USER2_PASSWORD` exist; without them it only runs the `public` project.
