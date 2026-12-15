-- Per-user daily caps on the AI Edge Functions (create-drink, import-recipe, scan-bottles).
-- reserve_ai_call() counts the user's calls in the last 24 hours and records a new one only if under the cap.
-- Only the Edge Functions (service role) can call it. Safe to re-run.
create table if not exists ai_usage_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  fn text not null check (fn in ('create-drink', 'import-recipe', 'scan-bottles')),
  created_at timestamptz not null default now()
);
create index if not exists ai_usage_log_user_fn_time on ai_usage_log (user_id, fn, created_at desc);
alter table ai_usage_log enable row level security; -- no policies: service role only

create or replace function reserve_ai_call(p_user uuid, p_fn text, p_limit integer)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  used integer;
  new_id uuid;
begin
  -- One caller at a time per user and function, so parallel requests cannot all pass the check.
  perform pg_advisory_xact_lock(hashtextextended(p_user::text || ':' || p_fn, 0));
  delete from ai_usage_log where user_id = p_user and created_at < now() - interval '7 days';
  select count(*) into used from ai_usage_log
    where user_id = p_user and fn = p_fn and created_at > now() - interval '24 hours';
  if used >= p_limit then
    return null;
  end if;
  insert into ai_usage_log (user_id, fn) values (p_user, p_fn) returning id into new_id;
  return new_id;
end;
$$;

revoke all on function reserve_ai_call(uuid, text, integer) from public, anon, authenticated;
grant execute on function reserve_ai_call(uuid, text, integer) to service_role;
