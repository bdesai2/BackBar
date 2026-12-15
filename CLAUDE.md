# Neon Bar — project context for Claude Code

A personal web app (owner + family/guests) to manage a home bar inventory and suggest cocktails and mocktails from it. This repo is new. It started as a chat workflow plus a static recipe-card prototype; this file carries over the decisions made there.

## Stack
React + TypeScript + Vite + Tailwind, Supabase (Postgres, Auth, Storage, Edge Functions), Claude API (vision + text). Tests: Vitest + React Testing Library, Playwright for E2E.

## Features (MVP first)
1. **Inventory**: add by typing, by photo upload, or by camera (`<input type="file" accept="image/*" capture="environment">`; no live video scanning). Track only bar ingredients: spirits, liqueurs/aperitifs/fortified wine, bitters, syrups/cordials, non-alcoholic spirits, wine. Do NOT track sodas, juices, citrus, simple syrup or common mixers.
2. **Photo scan**: Edge Function sends the image to Claude vision and returns JSON per bottle: `{brand, name, generic_type, category, abv, confidence}`. Low-confidence items go to a confirm screen. Never guess a brand.
3. **Matching**: "what can I make now" and "1 bottle away" are deterministic queries over the recipes table, not AI calls.
4. **Shopping ranking**: rank missing bottles by how many new classic recipes each unlocks (set math). Must be unit-tested.
5. **Recipe cards**: port `prototype/index.html` (filters, oz/ml toggle, ×1/×2/×4/×8 scaling, "mark as made", photo per card).
6. **Custom drinks** (LLM): only when the user taps "invent something new". Output is saved to the recipes table as `kind=custom, tested=false`.
7. Later: guest menu (public read-only link), AI drink images.

## Recipe accuracy rules
- Classics come from a curated seed table with fixed specs (start from the IBA official list). Specs must be checked against a reliable source; do not let the LLM write classic specs.
- Twists and customs are labeled as such; customs show "untested" until the user makes and rates them.
- Default user preference: **no egg or dairy** in drinks (filter on it; e.g., White Lady without egg white).
- Mocktails note that bitters contain alcohol.

## AI cost control (cache, don't re-call)
| Call | Strategy |
|---|---|
| Drink image | Generate once per `recipe_id`, store in Supabase Storage |
| Custom recipe | Save it; dedupe by `spec_hash` (normalized ingredients + amounts) |
| Suggestions | No AI: query recipes against inventory |
| Bottle scan | Match against the `products` catalog first; vision only for unknown bottles. Consider a UPC/barcode lookup to skip vision |

## Starting schema
```sql
products  (id, brand, name, generic_type, category, abv, upc, confirmed bool)
inventory (user_id, product_id, fill_level, added_at)
recipes   (id, name, kind check (kind in ('classic','twist','custom','mocktail')),
           spec_hash unique, specs jsonb, glass, garnish, steps jsonb, note,
           tested bool default false, rating int, image_path, source)
recipe_ingredients (recipe_id, generic_type, amount numeric, unit, optional bool)
user_prefs (user_id, no_egg bool, no_dairy bool, units text)
```
Use row-level security so each user sees only their own inventory and prefs.

## Hard parts
- **Brand → generic type mapping** (Cointreau → triple sec; Mango Shotta is a flavored tequila at 26% and cannot stand in for blanco). Claude suggests the mapping on add; the user confirms.
- **Seed data**: ~150 classics, entered and checked by hand. Budget 8–12 h; this is the biggest single task.

## Estimate (from planning)
About 41–61 h hand-coded (20–30 h with Claude Code). Minimal version (inventory, scan, matching, cards) is 25–35 h. Caching adds 3–5 h.

## Files in this repo
- `docs/inventory.md`: the owner's current bar (seed the first user's inventory from it).
- `docs/recipes-seed.json`: 15 recipes from the prototype (mostly twists and customs, not yet tested).
- `docs/assistant-prompt.md`: the chat workflow this app replaces; use it as the basis for the LLM prompts.
- `prototype/`: the static recipe-card page and its 15 AI-generated drink photos (640×480; `pb-cider.jpg` is low-res and should be regenerated).

## Suggested build order
1. Vite + Tailwind scaffold, Supabase project, schema + RLS migrations
2. Seed products, inventory and the 15 recipes
3. Matching + shopping-ranking logic with unit tests
4. Recipe cards UI (port the prototype)
5. Photo-scan Edge Function + confirm screen
6. Classic recipe seed expansion
7. Custom-drink generation with caching
8. Guest menu, then AI images

## Feature list rule
`docs/FEATURES.md` is the marketing source of truth. Any PR that adds, changes or removes a user-visible feature must update it in the same PR (status Live / In review / Planned, plus the change log). Plans go in `docs/ROADMAP.md`. When a PR merges or deploys, move its status along.
