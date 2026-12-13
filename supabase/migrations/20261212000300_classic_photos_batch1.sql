-- Photos for the first five generated classics (files live in public/img/recipes/).
-- Safe to re-run.
update recipes set image_path = '/img/recipes/negroni.jpg'          where name = 'Negroni'          and user_id is null;
update recipes set image_path = '/img/recipes/espresso-martini.jpg' where name = 'Espresso Martini' and user_id is null;
update recipes set image_path = '/img/recipes/mojito.jpg'           where name = 'Mojito'           and user_id is null;
update recipes set image_path = '/img/recipes/spritz.jpg'           where name = 'Spritz'           and user_id is null;
update recipes set image_path = '/img/recipes/margarita.jpg'        where name = 'Margarita'        and user_id is null;
