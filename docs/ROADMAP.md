# Neon Bar roadmap

Planned 2026-12-15. Priorities are the owner's. Sizes: S = under a day, M = 1-2 days, L = more.

## Done so far (for context)
Inventory (typed, photo, camera), bottle scan, matching and shopping ranking, recipe cards with photos on every recipe,
Create a drink (inventory / one-bottle-away / dream / mocktail), Add a recipe (link or description), private AI-made photos
(OpenAI, 15 per user per day), "I made this", star ratings and Untested/Tested status, E2E tests, neonbar.app.

## Next update: High priority
Build in this order; each step is its own PR.

| # | Feature | Size | Notes |
|---|---|---|---|
| 1 | **Phone navigation** | S | The Add recipe and Create recipe header buttons are hidden on phones. Reach them from the bottom nav or a "+" menu. |
| 2 | **Click an ingredient to see other drinks that use it** | S | Ingredients on cards and in the modal link to `/recipes?ingredient=<type>`. Shown as a removable chip with a count ("14 drinks with Campari"), marks what you own. Shopping-list items link there too. No database change. |
| 3 | **Personal filters: Made, Favorites, Want to try, Top rated** | M | Add `is_favorite` and `want_to_try` to `recipe_log`, allow `made_count` 0 ("made" means count > 0, update the Untested/Tested logic). Heart on cards and modal. "My drinks" chips combine with existing filters, kept in the URL. Top rated = 4 stars or more. |
| 4 | **Taste profile** | M | Learn flavour weights from ratings, favorites and made counts (flavour tags already exist). Shown on a small "Your taste" panel; used to sort suggestions. Needs #3. |
| 5 | **"What should I make tonight?"** | M | A button that picks from drinks you can make now, weighted by the taste profile, with a "Not this one" re-roll. Honours egg/dairy prefs and the active filters. Needs #4. |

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

## Unranked backlog (not yet prioritised)
Running-low flags and bottle cost (inventory already stores fill level) - installable app with offline recipes (PWA) -
shareable public pages for published drinks - recipe scan from a photo (menu or card) - barcode (UPC) lookup -
per-user rate limit on `create-drink` - recipe source link in the modal - "Made" photo upload or photo regeneration.

## Already exists (checked)
Search by name or ingredient.

## Dependencies and rules
- #3 before #4 before #5. Phone navigation and the ingredient click are independent.
- Migrations are applied to production only after approval and after the release containing the code is live.
- One PR per feature; E2E spec added for each user-visible feature.
