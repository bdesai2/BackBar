-- User-created recipes are private. Signed-in users may only write recipes
-- that they own AND that are kind 'custom' (readable only by the owner).
-- Shared recipes (classic/modern/twist/mocktail, user_id null) are written
-- by migrations only (service role bypasses RLS).

drop policy if exists recipes_insert_own on public.recipes;
drop policy if exists recipes_update_own on public.recipes;
drop policy if exists recipe_ingredients_insert_own on public.recipe_ingredients;

create policy recipes_insert_own on public.recipes
  for insert to authenticated
  with check (auth.uid() = user_id and kind = 'custom');

create policy recipes_update_own on public.recipes
  for update to authenticated
  using (auth.uid() = user_id and kind = 'custom')
  with check (auth.uid() = user_id and kind = 'custom');

create policy recipe_ingredients_insert_own on public.recipe_ingredients
  for insert to authenticated
  with check (exists (
    select 1 from public.recipes r
    where r.id = recipe_ingredients.recipe_id
      and r.user_id = auth.uid()
      and r.kind = 'custom'
  ));
