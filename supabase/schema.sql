-- RealPool 3D — Supabase Profiles & Match History Schema
-- Follows Supabase Postgres Best Practices & Security Checklist:
--   - RLS enabled on all public tables
--   - Explicit GRANTs for authenticated role
--   - TO authenticated + (select auth.uid()) ownership policies
--   - Both USING and WITH CHECK on UPDATE policies
--   - Trigger function placed in private schema with search_path = ''

create schema if not exists private;

-- 1. User Profiles Table (linked 1:1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  nickname text not null default '台球手',
  wins integer not null default 0 check (wins >= 0),
  losses integer not null default 0 check (losses >= 0),
  shots_taken integer not null default 0 check (shots_taken >= 0),
  balls_pocketed integer not null default 0 check (balls_pocketed >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Match History Table
create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  mode text not null check (mode in ('ai', 'online')),
  opponent_name text not null default '对手',
  result text not null check (result in ('win', 'loss')),
  reason text not null default '',
  created_at timestamptz not null default now()
);

-- Index for fast user match history queries
create index if not exists idx_matches_user_id_created_at
  on public.matches (user_id, created_at desc);

-- 3. Enable Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.matches enable row level security;

-- 4. Explicit Data API Grants (least privilege)
grant usage on schema public to authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert on public.matches to authenticated;

-- 5. RLS Policies for public.profiles
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles
  for insert
  to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- 6. RLS Policies for public.matches
drop policy if exists "matches_select_own" on public.matches;
create policy "matches_select_own"
  on public.matches
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "matches_insert_own" on public.matches;
create policy "matches_insert_own"
  on public.matches
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

-- 7. Trigger: auto-update updated_at (SECURITY INVOKER)
create or replace function private.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row
  execute function private.set_updated_at();

-- 8. Trigger: automatically create profile row when a new email user registers
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  default_nick text;
begin
  default_nick := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'nickname'), ''),
    split_part(coalesce(new.email, 'player'), '@', 1)
  );
  insert into public.profiles (id, email, nickname)
  values (new.id, coalesce(new.email, ''), left(default_nick, 14))
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function private.handle_new_user() from public;
revoke all on function private.handle_new_user() from anon;
revoke all on function private.handle_new_user() from authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function private.handle_new_user();
