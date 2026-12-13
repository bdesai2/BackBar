-- Early seeds stored image paths like 'docs/prototype/img/godfather.jpg' that never existed on the site.
-- The photos are served from /img/recipes/ (public/img/recipes in the repo).
-- The app already maps old paths at display time; this just cleans the data. Safe to re-run.
update recipes
set image_path = '/img/recipes/' || regexp_replace(image_path, '^.*/', '')
where image_path like 'docs/%';
