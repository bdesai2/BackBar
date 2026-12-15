-- Per-user "I made this" history and ratings. Recipes are shared, so this lives in its own table.
-- A custom (AI-made or imported) recipe counts as tested once its owner has made it. Safe to re-run.
create table if not exists recipe_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  recipe_id uuid not null references recipes(id) on delete cascade,
  made_count integer not null default 1 check (made_count >= 1),
  last_made_at timestamptz not null default now(),
  rating smallint check (rating between 1 and 5),
  created_at timestamptz not null default now(),
  unique (user_id, recipe_id)
);
create index if not exists recipe_log_user on recipe_log (user_id);
alter table recipe_log enable row level security;

drop policy if exists "recipe_log_read_own" on recipe_log;
create policy "recipe_log_read_own" on recipe_log for select using (auth.uid() = user_id);
drop policy if exists "recipe_log_insert_own" on recipe_log;
create policy "recipe_log_insert_own" on recipe_log for insert with check (auth.uid() = user_id);
drop policy if exists "recipe_log_update_own" on recipe_log;
create policy "recipe_log_update_own" on recipe_log for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "recipe_log_delete_own" on recipe_log;
create policy "recipe_log_delete_own" on recipe_log for delete using (auth.uid() = user_id);
