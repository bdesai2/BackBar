-- Step 2 Migration: Seed 15 recipes with ingredients
-- Run this once in Supabase SQL Editor to populate shared recipes
-- After running this, all users will see these recipes available

-- Insert recipes
insert into recipes (name, kind, specs, glass, garnish, steps, note, tested, image_path, source) values
('Godfather', 'classic', '{"serves": "1", "method": "Add both to a rocks glass over one large ice cube. Stir 15–20 seconds."}', 'rocks', 'None (orange peel optional)', '["Add both to a rocks glass over one large ice cube.", "Stir 15–20 seconds."]', 'Published specs range from equal parts to 4:1. Heavier amaretto here because yours is only 15%.', false, 'docs/prototype/img/godfather.jpg', 'IBA'),
('Toki Highball', 'classic', '{"serves": "1", "method": "Fill a tall glass with ice. Add whisky, then soda down the side. Stir once, gently, to keep the bubbles."}', 'highball', 'Lemon twist', '["Fill a tall glass with ice.", "Add whisky, then soda down the side.", "Stir once, gently, to keep the bubbles."]', 'Light and smoky. Chill the soda well.', false, 'docs/prototype/img/toki.jpg', 'IBA'),
('Tomate', 'classic', '{"serves": "1", "method": "Pour pastis and grenadine into a tall glass. Add the cold water last and watch it turn cloudy. Add ice after, if you want it."}', 'highball', 'None', '["Pour pastis and grenadine into a tall glass.", "Add the cold water last and watch it turn cloudy.", "Add ice after, if you want it."]', 'French apéritif: anise, light and pink. Adjust the water to taste.', false, 'docs/prototype/img/tomate.jpg', 'IBA'),
('Mulled Wine', 'classic', '{"serves": "Serves 4–5", "method": "Combine everything in a pot. Warm on low about 20 minutes. Do not boil. Ladle into mugs, leaving the spices behind."}', 'mug', 'Orange slice or cinnamon stick', '["Combine everything in a pot.", "Warm on low about 20 minutes. Do not boil.", "Ladle into mugs, leaving the spices behind."]', 'Boiling cooks off alcohol and turns the spices bitter.', false, 'docs/prototype/img/mulled.jpg', 'IBA'),
('Hot Toddy', 'classic', '{"serves": "1", "method": "Warm the mug with hot water, then empty it. Add everything and stir."}', 'mug', 'Lemon wheel studded with 3–4 cloves, cinnamon stick', '["Warm the mug with hot water, then empty it.", "Add everything and stir."]', 'Adjust agave and lemon to taste.', false, 'docs/prototype/img/toddy.jpg', 'IBA'),
('Absinthe-Rinsed Scotch Old Fashioned', 'twist', '{"serves": "1", "method": "Swirl the Absente in a chilled rocks glass; pour out the excess. Stir the rest with ice 20–30 seconds. Strain over one large cube."}', 'rocks', 'Expressed orange peel', '["Swirl the Absente in a chilled rocks glass; pour out the excess.", "Stir the rest with ice 20–30 seconds.", "Strain over one large cube."]', 'Sazerac technique. The classic uses rye or cognac with Peychaud''s, so this is a twist.', false, 'docs/prototype/img/absinthe-of.jpg', 'Curated'),
('Praline Pecan Old Fashioned', 'twist', '{"serves": "1", "method": "Stir all with ice 20–30 seconds. Strain over one large cube."}', 'rocks', 'Expressed orange peel', '["Stir all with ice 20–30 seconds.", "Strain over one large cube."]', 'Usually made with bourbon; Scotch makes it a twist. The praline replaces the sugar.', false, 'docs/prototype/img/praline-of.jpg', 'Curated'),
('Peanut Butter Old Fashioned', 'twist', '{"serves": "1", "method": "Stir all with ice 20–30 seconds. Strain over one large cube."}', 'rocks', 'Expressed orange peel', '["Stir all with ice 20–30 seconds.", "Strain over one large cube."]', 'The Scotch gives backbone to the sweet, 30% PB whiskey. No syrup needed.', false, 'docs/prototype/img/pb-of.jpg', 'Curated'),
('Paan Old Fashioned', 'custom', '{"serves": "1", "method": "Stir all with ice 20–30 seconds. Strain over one large cube. Taste; add ¼ oz more Jaan for more paan."}', 'rocks', 'Expressed orange peel', '["Stir all with ice 20–30 seconds.", "Strain over one large cube.", "Taste; add ¼ oz more Jaan for more paan."]', 'Untested. No syrup because the Jaan sweetens it.', false, 'docs/prototype/img/paan-of.jpg', null),
('Empress Winter Berry Fizz', 'custom', '{"serves": "1", "method": "Build everything except the gin over ice. Pour the Empress slowly over the back of a spoon so it floats. It shifts from indigo toward pink as it mixes in."}', 'highball', 'Rosemary sprig', '["Build everything except the gin over ice.", "Pour the Empress slowly over the back of a spoon so it floats.", "It shifts from indigo toward pink as it mixes in."]', 'Untested. A good one to make in front of guests.', false, 'docs/prototype/img/empress.jpg', null),
('Caramel Pecan Hot Cider', 'custom', '{"serves": "1", "method": "Pour hot cider into a mug. Stir in both liqueurs. Taste before adding any sweetener."}', 'mug', 'Cinnamon stick', '["Pour hot cider into a mug.", "Stir in both liqueurs.", "Taste before adding any sweetener."]', 'Untested.', false, 'docs/prototype/img/caramel-cider.jpg', null),
('PB&J Sour', 'custom', '{"serves": "1", "method": "Shake hard with ice. Strain over fresh ice."}', 'rocks', 'None', '["Shake hard with ice.", "Strain over fresh ice."]', 'Untested. Grape juice stands in for the raspberry liqueur usually used.', false, 'docs/prototype/img/pbj.jpg', null),
('Salted Caramel PB Coffee', 'custom', '{"serves": "1", "method": "Pour the coffee into a mug. Stir in both liqueurs; taste before sweetening. For a cold version, pour over ice."}', 'mug', 'None', '["Pour the coffee into a mug.", "Stir in both liqueurs; taste before sweetening.", "For a cold version, pour over ice."]', 'Untested. Tastes like a candy bar.', false, 'docs/prototype/img/pb-coffee.jpg', null),
('PB & Apple Hot Cider', 'custom', '{"serves": "1", "method": "Pour hot cider into a mug. Stir in the whiskey."}', 'mug', 'Cinnamon stick', '["Pour hot cider into a mug.", "Stir in the whiskey."]', 'Untested. Based on the classic snack of apple slices with peanut butter.', false, 'docs/prototype/img/pb-cider.jpg', null),
('Spiced Cranberry Spritz', 'mocktail', '{"serves": "1", "method": "Build the juices and agave over ice. Top with soda and stir once."}', 'highball', 'Rosemary sprig, orange wheel, cinnamon stick (optional)', '["Build the juices and agave over ice.", "Top with soda and stir once."]', 'Fully alcohol-free as written. Bitters would add trace alcohol.', false, 'docs/prototype/img/cran-spritz.jpg', 'Curated')
on conflict do nothing;

-- Insert ingredients (linking by recipe name)
insert into recipe_ingredients (recipe_id, generic_type, amount, unit, optional)
select r.id, ing.generic_type, ing.amount, ing.unit, ing.optional
from (
  select 'Godfather' as recipe_name, 'blended_malt_scotch'::text as generic_type, 2.0::numeric as amount, 'oz'::text as unit, false::boolean as optional
  union all select 'Godfather', 'amaretto', 1.0, 'oz', false
  union all select 'Toki Highball', 'japanese_whisky', 1.5, 'oz', false
  union all select 'Toki Highball', 'club_soda', 4.5, 'oz', false
  union all select 'Tomate', 'pastis', 1.0, 'oz', false
  union all select 'Tomate', 'grenadine', 0.25, 'oz', false
  union all select 'Tomate', 'water', 5.0, 'oz', false
  union all select 'Mulled Wine', 'red_wine', 1.0, 'bottle', false
  union all select 'Mulled Wine', 'cinnamon_stick', 2.0, 'ea', false
  union all select 'Mulled Wine', 'clove', 5.0, 'ea', false
  union all select 'Mulled Wine', 'star_anise', 2.0, 'ea', false
  union all select 'Mulled Wine', 'agave_nectar', 3.0, 'tbsp', false
  union all select 'Mulled Wine', 'rum', 2.0, 'oz', true
  union all select 'Hot Toddy', 'blended_malt_scotch', 1.5, 'oz', false
  union all select 'Hot Toddy', 'agave_nectar', 0.5, 'oz', false
  union all select 'Hot Toddy', 'lemon_juice', 0.5, 'oz', false
  union all select 'Hot Toddy', 'hot_water', 4.0, 'oz', false
  union all select 'Absinthe-Rinsed Scotch Old Fashioned', 'blended_malt_scotch', 2.0, 'oz', false
  union all select 'Absinthe-Rinsed Scotch Old Fashioned', 'agave_nectar', 0.25, 'oz', false
  union all select 'Absinthe-Rinsed Scotch Old Fashioned', 'angostura_aromatic', 2.0, 'dash', false
  union all select 'Absinthe-Rinsed Scotch Old Fashioned', 'angostura_orange', 1.0, 'dash', false
  union all select 'Absinthe-Rinsed Scotch Old Fashioned', 'absinthe', 0.25, 'oz', false
  union all select 'Praline Pecan Old Fashioned', 'blended_malt_scotch', 2.0, 'oz', false
  union all select 'Praline Pecan Old Fashioned', 'pecan_liqueur', 0.5, 'oz', false
  union all select 'Praline Pecan Old Fashioned', 'angostura_aromatic', 2.0, 'dash', false
  union all select 'Peanut Butter Old Fashioned', 'flavored_whiskey', 1.0, 'oz', false
  union all select 'Peanut Butter Old Fashioned', 'blended_malt_scotch', 1.0, 'oz', false
  union all select 'Peanut Butter Old Fashioned', 'angostura_aromatic', 2.0, 'dash', false
  union all select 'Paan Old Fashioned', 'blended_malt_scotch', 2.0, 'oz', false
  union all select 'Paan Old Fashioned', 'paan_liqueur', 0.5, 'oz', false
  union all select 'Paan Old Fashioned', 'angostura_aromatic', 1.0, 'dash', false
  union all select 'Paan Old Fashioned', 'angostura_orange', 1.0, 'dash', false
  union all select 'Empress Winter Berry Fizz', 'cranberry_juice', 1.0, 'oz', false
  union all select 'Empress Winter Berry Fizz', 'lemon_juice', 0.5, 'oz', false
  union all select 'Empress Winter Berry Fizz', 'agave_nectar', 0.25, 'oz', false
  union all select 'Empress Winter Berry Fizz', 'club_soda', 2.0, 'oz', false
  union all select 'Empress Winter Berry Fizz', 'gin', 1.5, 'oz', false
  union all select 'Caramel Pecan Hot Cider', 'hot_apple_cider', 6.0, 'oz', false
  union all select 'Caramel Pecan Hot Cider', 'flavored_vodka', 1.0, 'oz', false
  union all select 'Caramel Pecan Hot Cider', 'pecan_liqueur', 0.5, 'oz', false
  union all select 'PB&J Sour', 'flavored_whiskey', 1.5, 'oz', false
  union all select 'PB&J Sour', 'concord_grape_juice', 2.0, 'oz', false
  union all select 'PB&J Sour', 'lemon_juice', 0.5, 'oz', false
  union all select 'Salted Caramel PB Coffee', 'flavored_whiskey', 1.0, 'oz', false
  union all select 'Salted Caramel PB Coffee', 'flavored_vodka', 0.5, 'oz', false
  union all select 'Salted Caramel PB Coffee', 'hot_black_coffee', 6.0, 'oz', false
  union all select 'PB & Apple Hot Cider', 'flavored_whiskey', 1.5, 'oz', false
  union all select 'PB & Apple Hot Cider', 'hot_apple_cider', 5.0, 'oz', false
  union all select 'Spiced Cranberry Spritz', 'cranberry_juice', 2.0, 'oz', false
  union all select 'Spiced Cranberry Spritz', 'lemon_juice', 0.5, 'oz', false
  union all select 'Spiced Cranberry Spritz', 'agave_nectar', 0.5, 'oz', false
  union all select 'Spiced Cranberry Spritz', 'club_soda', 3.0, 'oz', false
) ing
join recipes r on r.name = ing.recipe_name
on conflict do nothing;
