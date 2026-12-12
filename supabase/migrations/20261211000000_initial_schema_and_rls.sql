-- Step 1 Migration: Initial schema with RLS policies
-- Created: 2026-12-11

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Products table (shared, read-only for all users)
create table products (
  id uuid primary key default uuid_generate_v4(),
  created_at timestamp with time zone not null default now(),
  brand text not null,
  name text not null,
  generic_type text not null,
  category text not null check (category in ('spirit', 'liqueur', 'bitter', 'syrup', 'wine', 'other')),
  abv numeric,
  upc text,
  confirmed boolean not null default false,
  unique(brand, name, abv)
);

-- Inventory table (user-owned)
create table inventory (
  id uuid primary key default uuid_generate_v4(),
  created_at timestamp with time zone not null default now(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references products(id) on delete cascade,
  fill_level text not null default 'full' check (fill_level in ('full', 'partial', 'low')),
  added_at timestamp with time zone not null default now(),
  unique(user_id, product_id)
);

-- Recipes table (can be classic/shared or custom/user-owned)
create table recipes (
  id uuid primary key default uuid_generate_v4(),
  created_at timestamp with time zone not null default now(),
  user_id uuid references auth.users(id) on delete cascade,
  name text not null,
  kind text not null check (kind in ('classic', 'twist', 'custom', 'mocktail')),
  spec_hash text,
  specs jsonb not null,
  glass text not null,
  garnish text,
  steps jsonb not null,
  note text,
  tested boolean not null default false,
  rating integer check (rating >= 0 and rating <= 5),
  image_path text,
  source text,
  unique(spec_hash)
);

-- Recipe ingredients table (normalized: generic type, not specific brand)
create table recipe_ingredients (
  id uuid primary key default uuid_generate_v4(),
  created_at timestamp with time zone not null default now(),
  recipe_id uuid not null references recipes(id) on delete cascade,
  generic_type text not null,
  amount numeric not null,
  unit text not null,
  optional boolean not null default false
);

-- User preferences table (user-owned)
create table user_prefs (
  id uuid primary key default uuid_generate_v4(),
  created_at timestamp with time zone not null default now(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  no_egg boolean not null default true,
  no_dairy boolean not null default true,
  units text not null default 'oz' check (units in ('oz', 'ml'))
);

-- Create indexes for common queries
create index idx_inventory_user_id on inventory(user_id);
create index idx_inventory_product_id on inventory(product_id);
create index idx_recipes_kind on recipes(kind);
create index idx_recipes_user_id on recipes(user_id);
create index idx_recipe_ingredients_recipe_id on recipe_ingredients(recipe_id);
create index idx_recipe_ingredients_generic_type on recipe_ingredients(generic_type);
create index idx_user_prefs_user_id on user_prefs(user_id);

-- Enable Row Level Security on all tables
alter table products enable row level security;
alter table inventory enable row level security;
alter table recipes enable row level security;
alter table recipe_ingredients enable row level security;
alter table user_prefs enable row level security;

-- RLS Policies: Products (public read-only)
create policy "products_read_all"
  on products for select
  using (true);

-- RLS Policies: Inventory (user can see only their own)
create policy "inventory_read_own"
  on inventory for select
  using (auth.uid() = user_id);

create policy "inventory_insert_own"
  on inventory for insert
  with check (auth.uid() = user_id);

create policy "inventory_update_own"
  on inventory for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "inventory_delete_own"
  on inventory for delete
  using (auth.uid() = user_id);

-- RLS Policies: Recipes (classic/shared are public; custom are user-owned)
create policy "recipes_read_classic"
  on recipes for select
  using (kind in ('classic', 'twist', 'mocktail') or auth.uid() = user_id);

create policy "recipes_insert_own"
  on recipes for insert
  with check (auth.uid() = user_id or user_id is null);

create policy "recipes_update_own"
  on recipes for update
  using (auth.uid() = user_id or user_id is null)
  with check (auth.uid() = user_id or user_id is null);

create policy "recipes_delete_own"
  on recipes for delete
  using (auth.uid() = user_id);

-- RLS Policies: Recipe Ingredients (allow read if recipe is readable)
create policy "recipe_ingredients_read"
  on recipe_ingredients for select
  using (
    exists(
      select 1 from recipes
      where recipes.id = recipe_ingredients.recipe_id
      and (recipes.kind in ('classic', 'twist', 'mocktail') or auth.uid() = recipes.user_id)
    )
  );

create policy "recipe_ingredients_insert_own"
  on recipe_ingredients for insert
  with check (
    exists(
      select 1 from recipes
      where recipes.id = recipe_ingredients.recipe_id
      and (auth.uid() = recipes.user_id or recipes.user_id is null)
    )
  );

-- RLS Policies: User Prefs (user can see/edit only their own)
create policy "user_prefs_read_own"
  on user_prefs for select
  using (auth.uid() = user_id);

create policy "user_prefs_insert_own"
  on user_prefs for insert
  with check (auth.uid() = user_id);

create policy "user_prefs_update_own"
  on user_prefs for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
