# Neon Bar: feature list

The single source of truth for what the app does, written so it can be turned into marketing pages.
Plans live in `docs/ROADMAP.md`; this file lists what has been built.

**Keep it current.** Every PR that adds, changes or removes a user-visible feature updates this file in the same PR
(rule in `CLAUDE.md`). Statuses: **Live** (on neonbar.app), **In review** (PR open, not live), **Planned** (see roadmap).

## The pitch (facts safe to use)
- A home-bar companion: tell it what bottles you own, and it shows what you can make tonight and which single bottle would unlock the most new drinks.
- AI that invents drinks from your own bottles, and a "dream drink" that ignores your bottles entirely.
- Your own creations stay private to you.
- Mobile-first web app, installable later (planned). Sign in with email or Google.
- Domain: neonbar.app. Look and feel: dark, neon-lit bar theme.

## Features

### Know what you have
| Feature | What the user gets | Status |
|---|---|---|
| **Inventory** | Add bottles by typing, by uploading a photo, or with the phone camera. Tracks bar ingredients (spirits, liqueurs, fortified wine, bitters, syrups, non-alcoholic spirits, wine), not everyday mixers like soda or juice. | Live |
| **Bottle scan** | Photograph your shelf; AI identifies each bottle. Unsure ones go to a confirm screen, and it never guesses a brand. | Live |

### Find something to make
| Feature | What the user gets | Status |
|---|---|---|
| **What can I make now** | Every drink sorted into "Can make", "1 away" and "Need more", based on your bottles. Instant, no AI wait. | Live |
| **Shopping list that pays off** | Ranks missing bottles by how many new drinks each one unlocks. Expand a bottle to see mini cards of those drinks (and drinks it gets you closer to) and open any of them. | Live |
| **Recipe library** | 133 shared recipes with a photo on every one: 105 classic cocktails, 24 modern drinks credited to their creators and bars, plus twists and a mocktail. | Live |
| **Add and create from your phone** | A floating + button on every screen opens "Add a recipe" and "Create a drink", so everything on the desktop header is reachable on a phone. | Live |
| **What should I make tonight?** | One pick from the drinks you can make right now, with the reason it fits, a "show me another" button, and a strength choice (anything, light, medium, strong, no alcohol). Skips drinks you rated 1-2 stars or made in the last 3 days. | In review |
| **Your taste profile** | Learns the flavors, bottles and strength you like from the drinks you favorite, want to try, make and rate, and shows it back to you. Private to you; no AI used. | In review |
| **Click an ingredient** | Tap any ingredient on a card or in a recipe to see every other drink that uses it ("Drinks with Campari"), and tap a bottle on your shopping list to see all its drinks. | In review |
| **My drinks filters** | Heart a drink as a favorite, mark it "want to try", then filter your recipes to Made, Favorites, Want to try or Top rated (4 stars and up). Works before you have made the drink. | In review |
| **Strength and calories** | Each drink shows an estimated strength, ABV and calories. These are estimates. | Live |
| **Filters and search** | Search by name or ingredient; filter by what you can make, strength, flavour, colour and country of origin. | Live |
| **Your diet settings** | Egg and dairy are excluded by default; switch them in Settings. | Live |
| **Units and scaling** | Switch between oz and ml; scale a recipe x1, x2, x4 or x8. | Live |

### Make it yours (AI)
| Feature | What the user gets | Status |
|---|---|---|
| **Create a drink** | Pick a mood (flavours, strength, base spirit) and an occasion; AI invents a drink from your bottles, plus a "one bottle away" upgrade and a "dream drink" that ignores your inventory and lists what you'd need to buy. | Live |
| **No-alcohol mode** | A "No alcohol" strength option makes mocktails. | Live |
| **Add a recipe** | Paste a link to a recipe page or describe a drink; it becomes a recipe checked against your bar, with missing ingredients highlighted. Saved privately. | Live |
| **Private AI photos** | AI-made and imported drinks get their own photo, visible only to you. Also a "Make a photo" button on any of your recipes without one. | In review (code merged; needs deploy of the daily-cap change below to be fully live) |
| **Fair-use daily caps** | Daily limits on AI actions (20 drink creations, 30 imports, 30 bottle scans) keep the service reliable and affordable. | In review (#46) |

### Track your own taste
| Feature | What the user gets | Status |
|---|---|---|
| **I made this** | Mark a drink as made; see how many times and when you last made it. | Live |
| **Star ratings** | Rate drinks 1 to 5 stars. | Live |
| **Tested status** | Your AI-made and imported drinks read "Untested" until you make them, then "Tested" with your stars. | Live |

### Privacy and trust
| Feature | What the user gets | Status |
|---|---|---|
| **Private by default** | Drinks you create or import, and their photos, are visible only to you. Enforced in the database, not just the screen. | Live |
| **Sign in** | Email and password, or Google. | Live |

### Behind the scenes (not for marketing copy, useful for credibility)
Automated tests on every change (unit tests and a browser test suite against a separate test database); recipe specs for classics come from a curated list, never written by AI; every AI answer is re-checked by the app before it is shown or saved.

## Coming soon (from the roadmap, not yet built)
Installable app; recipe scan from a photo; taste profile; "What should I make tonight?"; edit and delete your own recipes; guest menu; shareable pages. Full list and order: `docs/ROADMAP.md`.

## Copy guidance
- Say "estimated" for strength, ABV and calories.
- Say AI-made drinks are "untested until you make them".
- Do not claim medical, health or allergy advice. Do not call the app "official IBA" or imply endorsement by any bar or bartender; modern drinks are credited to their creators.
- Do not list a feature marked In review or Planned as available.
- Counts (133 recipes) change; re-check the Recipes page before publishing.

## Change log (newest first)
- 2026-12-15: What should I make tonight? and your taste profile (in review).
- 2026-12-15: Click an ingredient to see other drinks with it; favorites, want to try and top rated filters (in review). Phone navigation is live.
- 2026-12-15: Phone navigation: floating + button for Add a recipe and Create a drink (now live).
- 2026-12: Fair-use daily AI caps (in review). I made this, ratings, tested status. Private AI photos for created and imported drinks. Photos for all 133 shared recipes (105 classics, 24 modern). Add a recipe from a link or description. Neon Bar name and neonbar.app. Create a drink: dream drink and no-alcohol mode. Shopping list mini cards.
