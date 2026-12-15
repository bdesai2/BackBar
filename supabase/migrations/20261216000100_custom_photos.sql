-- Photos for existing user-created (AI and imported) recipes that had none. Only fills empty image_path. Safe to re-run.
update recipes set image_path = '/img/recipes/blueberry-margarita.jpg' where name = 'Blueberry Margarita' and kind = 'custom' and image_path is null;
update recipes set image_path = '/img/recipes/blueberry-winter-smash.jpg' where name = 'Blueberry Winter Smash' and kind = 'custom' and image_path is null;
update recipes set image_path = '/img/recipes/book-club-blush.jpg' where name = 'Book Club Blush' and kind = 'custom' and image_path is null;
update recipes set image_path = '/img/recipes/cava-blueberry-lavender.jpg' where name = 'Cava Blueberry Lavender' and kind = 'custom' and image_path is null;
update recipes set image_path = '/img/recipes/chamoy-sunset-rojo.jpg' where name = 'Chamoy Sunset Rojo' and kind = 'custom' and image_path is null;
update recipes set image_path = '/img/recipes/chapter-and-verse-fizz.jpg' where name = 'Chapter and Verse Fizz' and kind = 'custom' and image_path is null;
update recipes set image_path = '/img/recipes/grapefruit-paloma.jpg' where name = 'Grapefruit Paloma' and kind = 'custom' and image_path is null;
update recipes set image_path = '/img/recipes/mango-lucero-michelada.jpg' where name = 'Mango Lucero Michelada' and kind = 'custom' and image_path is null;
update recipes set image_path = '/img/recipes/marigold-rooh-fizz.jpg' where name = 'Marigold Rooh Fizz' and kind = 'custom' and image_path is null;
update recipes set image_path = '/img/recipes/paan-mojito.jpg' where name = 'Paan Mojito' and kind = 'custom' and image_path is null;
update recipes set image_path = '/img/recipes/passion-fruit-margarita.jpg' where name = 'Passion Fruit Margarita' and kind = 'custom' and image_path is null;
update recipes set image_path = '/img/recipes/passionfruit-mojito.jpg' where name = 'Passionfruit Mojito' and kind = 'custom' and image_path is null;
update recipes set image_path = '/img/recipes/the-grinch-cocktail.jpg' where name = 'The Grinch Cocktail' and kind = 'custom' and image_path is null;
update recipes set image_path = '/img/recipes/yuletide-ember.jpg' where name = 'Yuletide Ember' and kind = 'custom' and image_path is null;
