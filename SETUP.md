# Home Bar — Setup Guide

## What was created

### Frontend (Vite + React + TypeScript + Tailwind)
- **Build tool**: Vite 5.4+ with React Fast Refresh
- **Language**: TypeScript with strict mode
- **Styling**: Tailwind CSS with bar-themed colors (dark gold/amber palette)
- **Testing**: Vitest + React Testing Library + Playwright E2E
- **Entry point**: `src/main.tsx` → `index.html`

### Project Structure
```
src/
  App.tsx                    # Main router (5 routes)
  index.css                  # Tailwind & component layers
  main.tsx                   # React entry
  types/database.ts          # Supabase type-safe schema
  lib/
    supabase.ts              # Supabase client initialization
    seed.ts                  # Seed data functions
  contexts/
    AuthContext.tsx          # Auth state + login/signup/logout
  components/
    Header.tsx               # Nav bar with user email + logout
    ProtectedRoute.tsx       # Auth guard redirect to login
  pages/
    LoginPage.tsx            # Email/password + Google sign-in
    SignupPage.tsx           # Sign up + Google auth
    AuthCallbackPage.tsx     # OAuth callback handler
    DashboardPage.tsx        # Home screen (links to setup)
    SeedPage.tsx             # Initial data seed UI
```

### Database (Supabase + PostgreSQL + RLS)

#### Schema
- **products**: master catalog (spirits, liqueurs, bitters, syrups, wine)
- **inventory**: user's bottles per product
- **recipes**: drinks (classics, twists, customs, mocktails) with JSON specs
- **recipe_ingredients**: normalized ingredients (generic type, amount, unit, optional)
- **user_prefs**: user preferences (no_egg, no_dairy, units: oz/ml)

#### RLS Policies
✓ Products: public read-only
✓ Inventory: user sees only own bottles
✓ Recipes: classics/twists/mocktails are public; customs are user-owned
✓ Recipe ingredients: visible if recipe is readable
✓ User prefs: user sees only their own

#### Seed data
- 27 products from your bar inventory loaded (spirits, liqueurs, bitters, syrups, wine)

## Getting Started

### 1. Install dependencies
```bash
cd c:\Projects\AI projects\home-bar
npm install
```

### 2. Set up Supabase
- Create a new Supabase project at https://supabase.com
- Copy `.env.example` → `.env.local`
- Paste your project URL and anon key into `.env.local`:
  ```
  VITE_SUPABASE_URL=https://your-project.supabase.co
  VITE_SUPABASE_ANON_KEY=your-anon-key
  ```

### 3. Run migrations
In your Supabase dashboard (SQL Editor):
1. Copy contents of `supabase/migrations/20261211000000_initial_schema_and_rls.sql`
2. Run the query
3. Repeat for `20261211000001_seed_products.sql` to seed 27 products

### 4. Start development
```bash
npm run dev
```
App runs on http://localhost:5173

### 5. First Time Setup

**Option A: Email/Password**
- Click "Sign up" on login page
- Create account with email + password
- Auto-login → redirected to dashboard

**Option B: Google OAuth** (recommended)
- Follow setup in `GOOGLE_OAUTH_SETUP.md`
- Click "Sign in with Google" on login page
- Redirected to Google → back to dashboard

### 6. Seed Your Data
Once logged in:
1. Click "Setup Data" on dashboard
2. Click "Seed 15 Recipes" → adds 15 cocktails + mocktails
3. Click "Seed My Inventory" → adds your 23 bottles + user prefs
4. Done! Now you have recipes + inventory ready to work with

### 7. Run tests
```bash
npm test                 # Unit & component tests
npm run test:ui          # Vitest UI
npm run test:e2e         # Playwright E2E (requires app running)
```

### 8. Build for production
```bash
npm run build
npm run preview
```

## Routes
- `/login` → Login page (email or Google)
- `/signup` → Sign up page (email or Google)
- `/auth/callback` → OAuth callback (auto-redirects to dashboard)
- `/dashboard` → Home dashboard (protected, shows setup + feature cards)
- `/seed` → Initial data seeding (protected)
- `/` → Redirects to `/dashboard`

## Configuration Files
- `vite.config.ts`: Vite + React plugin
- `tailwind.config.js`: Color theme + component utilities
- `tsconfig.json`: TypeScript strict mode
- `vitest.config.ts`: Test runner
- `playwright.config.ts`: E2E configuration
- `package.json`: Dependencies & scripts
- `GOOGLE_OAUTH_SETUP.md`: Google OAuth setup guide (optional)

## Authentication
✅ Email/password signup, login, logout
✅ Google OAuth login (after setup)
✅ Session persists across page reloads
✅ Row-level security protects user data

## Next Steps (Build Order)
1. ✅ Vite + Tailwind scaffold, Supabase schema + RLS
2. ✅ Authentication (email + Google OAuth) + seeding
3. **→ Matching + shopping-ranking logic (unit tests)**
4. Recipe cards UI (port from prototype)
5. Photo-scan Edge Function + confirm screen
6. Classic recipe seed expansion (150 recipes)
7. Custom-drink generation (LLM calls with caching)
8. Guest menu + AI images

