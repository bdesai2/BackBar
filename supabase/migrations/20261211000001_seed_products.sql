-- Seed data: Initial products from inventory.md
-- Run this after the main migration

insert into products (brand, name, generic_type, category, abv, confirmed) values
-- Spirits
('Goodnight Loving', 'Goodnight Loving', 'vodka', 'spirit', 40, true),
('Empress', '1908 Indigo Gin', 'gin', 'spirit', 42, true),
('Havana Club', 'Añejo 7', 'rum', 'spirit', 40, true),
('Monkey Shoulder', 'Monkey Shoulder', 'blended_malt_scotch', 'spirit', 40, true),
('The Glenlivet', 'Triple Cask Matured', 'single_malt_scotch', 'spirit', 40, true),
('Suntory', 'Toki Black', 'japanese_whisky', 'spirit', 43, true),
('Ole Smoky', 'Peanut Butter', 'flavored_whiskey', 'spirit', 30, true),
('Stoli', 'Salted Karamel', 'flavored_vodka', 'spirit', 35, true),
('Mango Shotta', 'Mango Shotta', 'flavored_tequila', 'spirit', 26, true),
('Absente', 'Absinthe Refined', 'absinthe', 'spirit', 55, true),

-- Liqueurs, aperitifs, fortified
('Gallo', 'Extra Dry Vermouth', 'dry_vermouth', 'liqueur', 15, true),
('Evangeline', 'Praline', 'pecan_liqueur', 'liqueur', 15, true),
('Malibu', 'Original Coconut Rum', 'coconut_rum', 'liqueur', 20, true),
('Leñez', 'Curaçao Blue', 'triple_sec', 'liqueur', 40, true),
('Villa Cardea', 'Limoncello', 'limoncello', 'liqueur', 28, true),
('Mr. Stacks', 'Amaretto', 'amaretto', 'liqueur', 15, true),
('Mr. Stacks', 'Sour Apple Schnapps', 'sour_apple_schnapps', 'liqueur', 20, true),
('Drillaud', 'Pineapple Liqueur', 'pineapple_liqueur', 'liqueur', 20, true),
('Jaan', 'Paan Liqueur', 'paan_liqueur', 'liqueur', 25, true),
('Henri Bardouin', 'Grand Cru Pastis', 'pastis', 'liqueur', 45, true),

-- Bitters
('Angostura', 'Aromatic Bitters', 'angostura_aromatic', 'bitter', 44.7, true),
('Angostura', 'Orange Bitters', 'angostura_orange', 'bitter', 44.7, true),
('Fee Brothers', 'Lemon Bitters', 'fee_lemon', 'bitter', 35, true),
('Wild Life Distillery', 'Alberta Botanical Bitters', 'wild_life_botanical', 'bitter', 42, true),

-- Syrups & cordials
('Rose''s', 'Grenadine', 'grenadine', 'syrup', null, true),
('Spec''s', 'Light Organic Agave Nectar', 'agave_nectar', 'syrup', null, true),

-- Wine
('Tuesday Night', 'Red', 'red_wine', 'wine', 13, true)
on conflict do nothing;
