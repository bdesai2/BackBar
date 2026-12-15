# Neon Bar roadmap

Planned 2026-12-15. Priorities are the owner's. Sizes: S = under a day, M = 1-2 days, L = more.

## Done so far (for context)
Inventory (typed, photo, camera), bottle scan, matching and shopping ranking, recipe cards with photos on every recipe,
Create a drink (inventory / one-bottle-away / dream / mocktail), Add a recipe (link or description), private AI-made photos
(OpenAI, 15 per user per day), "I made this", star ratings and Untested/Tested status, E2E tests, neonbar.app.

## Very high priority: do first
| Feature | Size | Notes |
|---|---|---|
| **Per-user rate limit on AI calls** | S-M | `create-drink` has no limit today, and every call costs Claude tokens. Add a shared `ai_usage_log` table (user, function, time) and a daily cap checked in the Edge Function before calling the model, as `generate-photo` already does with `recipe_photo_log`. A failed or refused call does not count. Friendly "try again tomorrow" message. Proposed starting caps (to confirm): `create-drink` 20 per day, `import-recipe` 30, `scan-bottles` 30; one config place to change them. Cover `import-recipe` and `scan-bottles` in the same change since they cost the same way. |

## Next update: High priority
Build in this order; each step is its own PR.

| # | Feature | Size | Notes |
|---|---|---|---|
| 1 | **Phone navigation** (done) | S | The Add recipe and Create recipe header buttons are hidden on phones. Reach them from the bottom nav or a "+" menu. |
| 2 | **Installable app (PWA)** | S-M | Web manifest, icons (Neon Bar), service worker, "Add to Home Screen" on phones. Offline: the shell and the recipes you have already loaded. Never cache signed photo links or API responses with user data. Pairs with phone navigation. |
| 3 | **Click an ingredient to see other drinks that use it** (built, in review) | S | Ingredients on cards and in the modal link to `/recipes?ingredient=<type>`. Shown as a removable chip with a count ("14 drinks with Campari"), marks what you own. Shopping-list items link there too. No database change. |
| 4 | **Personal filters: Made, Favorites, Want to try, Top rated** (built, in review) | M | Add `is_favorite` and `want_to_try` to `recipe_log`, allow `made_count` 0 ("made" means count > 0, update the Untested/Tested logic). Heart on cards and modal. "My drinks" chips combine with existing filters, kept in the URL. Top rated = 4 stars or more. |
| 5 | **Recipe scan from a photo** | M-L | One of the app's core intentions. Photograph a recipe card, cookbook page, menu or screenshot; vision reads it into the same draft as "Add a recipe" (ingredients checked against what you own, missing ones highlighted, saved privately, photo generated). Reuses the `import-recipe` result schema and the client-side checks; add an image input (compress first, as the bottle scan does) and a "Scan a recipe" mode on `/import`. A menu with several drinks lets you pick which to add. Counts against the AI rate limit. |
| 6 | **Taste profile** | M | Learn flavour weights from ratings, favorites and made counts (flavour tags already exist). Shown on a small "Your taste" panel; used to sort suggestions. Needs #4. |
| 7 | **"What should I make tonight?"** | M | A button that picks from drinks you can make now, weighted by the taste profile, with a "Not this one" re-roll. Honours egg/dairy prefs and the active filters. Needs #6. |

## Then (Medium)
| Feature | Size | Notes |
|---|---|---|
| **Edit and delete your own custom recipes** | M | Edit ingredients, steps, name, glass, garnish; delete with confirm (also removes the private photo and log row). Lets you clean up the 6 duplicate customs in production. RLS already limits writes to own custom rows. Re-check `spec_hash` on edit. |
| **Admin publishes a custom drink to the public collection** | M | New `app_admins` table (server-checked, you are the only row). "Publish" button visible to admins on their own customs. A security-definer function **copies** the drink into a new shared kind `house` (no owner, credited "Neon Bar"); the private original stays. "Unpublish" deletes only the copy. Published photo is copied to a public bucket. Update the `kind` check and the read policy. |
| **Guest menu** | L | The original plan's item 7: public read-only link, 4-6 drinks, at least one mocktail, mixed flavours, one batchable; one-line descriptions, prep list, batch maths scaled to headcount (stirred batches add 20-25% water). Specified in `docs/assistant-prompt.md`. |

## Low priority
| Feature | Size | Notes |
|---|---|---|
| **Personal notes on any recipe** | S | `notes` column on `recipe_log`; private to the user. |
| **Substitution hints** | M | "Missing Campari? Aperol works." Curated substitute map used by matching to show near-misses; labelled clearly as a swap. |
| **Menu and party planner** | M | Pick several drinks, get a combined shopping list and batch amounts. Pairs with the guest menu. |
| **Household sharing** | L | Family members share one bar. Needs a household table and revised inventory RLS. |
| **Shareable public pages** for published drinks | M | Public page per published drink with photo and link preview. Needs admin publish. |
| **Barcode (UPC) lookup** | M | Skip the photo scan for bottles already in the catalog. |
| **Running-low flags and bottle cost** | M | Owner may not build this. Inventory already stores fill level. |

## Unranked backlog (not yet prioritised)
Recipe source link in the modal - photo upload or photo regeneration for your own recipes.

## Already exists (checked)
Search by name or ingredient.

## Dependencies and rules
- Rate limits first (before more AI features ship). Personal filters before taste profile before "tonight". Phone navigation, the installable app, the ingredient click and the recipe scan are independent of each other.
- Migrations are applied to production only after approval and after the release containing the code is live.
- One PR per feature; E2E spec added for each user-visible feature.
