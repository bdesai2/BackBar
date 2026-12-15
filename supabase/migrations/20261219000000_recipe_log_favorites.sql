-- Favorites and "want to try" live next to the made-it history, so a drink can be favorited before it is made.
-- made_count may now be 0 ("not made yet"), and last_made_at is empty until the first time. Safe to re-run.
alter table recipe_log drop constraint if exists recipe_log_made_count_check;
alter table recipe_log add constraint recipe_log_made_count_check check (made_count >= 0);
alter table recipe_log alter column made_count set default 0;
alter table recipe_log alter column last_made_at drop not null;
alter table recipe_log alter column last_made_at drop default;
alter table recipe_log add column if not exists is_favorite boolean not null default false;
alter table recipe_log add column if not exists want_to_try boolean not null default false;
