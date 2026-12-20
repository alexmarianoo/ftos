-- Restrict Fast Tennis OS data to approved accounts.
-- Mirrors the live migration restrict_rls_to_approved_users on nawzndifhmcezdceqxer.
-- Safe to apply after the original 0001 policies or after the updated 0001 file.

create table if not exists public.approved_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text,
  created_at timestamptz not null default now()
);

alter table public.approved_users enable row level security;

create or replace function public.is_approved_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.approved_users
    where user_id = auth.uid()
  );
$$;

revoke all on function public.is_approved_user() from public;
revoke all on function public.is_approved_user() from anon;
grant execute on function public.is_approved_user() to authenticated;

drop policy if exists "Users can check own approved status" on public.approved_users;
create policy "Users can check own approved status"
  on public.approved_users for select to authenticated
  using (user_id = (select auth.uid()));

insert into public.approved_users (user_id, email)
select id, email
from auth.users
on conflict (user_id) do nothing;

drop policy if exists "Authenticated users can read cities" on public.cities;
drop policy if exists "Approved users can read cities" on public.cities;
create policy "Approved users can read cities"
  on public.cities for select to authenticated
  using ((select public.is_approved_user()));

drop policy if exists "Authenticated users can read tennis facilities" on public.tennis_facilities;
drop policy if exists "Authenticated users can insert tennis facilities" on public.tennis_facilities;
drop policy if exists "Authenticated users can update tennis facilities" on public.tennis_facilities;
drop policy if exists "Approved users can read tennis facilities" on public.tennis_facilities;
drop policy if exists "Approved users can insert tennis facilities" on public.tennis_facilities;
drop policy if exists "Approved users can update tennis facilities" on public.tennis_facilities;

create policy "Approved users can read tennis facilities"
  on public.tennis_facilities for select to authenticated
  using ((select public.is_approved_user()));

create policy "Approved users can insert tennis facilities"
  on public.tennis_facilities for insert to authenticated
  with check ((select public.is_approved_user()));

create policy "Approved users can update tennis facilities"
  on public.tennis_facilities for update to authenticated
  using ((select public.is_approved_user()))
  with check ((select public.is_approved_user()));

drop policy if exists "Authenticated users can read land listings" on public.land_listings;
drop policy if exists "Authenticated users can insert land listings" on public.land_listings;
drop policy if exists "Authenticated users can update land listings" on public.land_listings;
drop policy if exists "Approved users can read land listings" on public.land_listings;
drop policy if exists "Approved users can insert land listings" on public.land_listings;
drop policy if exists "Approved users can update land listings" on public.land_listings;

create policy "Approved users can read land listings"
  on public.land_listings for select to authenticated
  using ((select public.is_approved_user()));

create policy "Approved users can insert land listings"
  on public.land_listings for insert to authenticated
  with check ((select public.is_approved_user()));

create policy "Approved users can update land listings"
  on public.land_listings for update to authenticated
  using ((select public.is_approved_user()))
  with check ((select public.is_approved_user()));

drop policy if exists "Authenticated users can read market scores" on public.market_scores;
drop policy if exists "Approved users can read market scores" on public.market_scores;
create policy "Approved users can read market scores"
  on public.market_scores for select to authenticated
  using ((select public.is_approved_user()));

drop policy if exists "Authenticated users can read agent runs" on public.agent_runs;
drop policy if exists "Approved users can read agent runs" on public.agent_runs;
create policy "Approved users can read agent runs"
  on public.agent_runs for select to authenticated
  using ((select public.is_approved_user()));

do $$
begin
  if to_regclass('public.score_settings') is null then
    return;
  end if;

  execute 'alter table public.score_settings enable row level security';
  execute 'drop policy if exists "Authenticated users can read score_settings" on public.score_settings';
  execute 'drop policy if exists "Authenticated users can update score_settings" on public.score_settings';
  execute 'drop policy if exists "Approved users can read score_settings" on public.score_settings';
  execute 'drop policy if exists "Approved users can update score_settings" on public.score_settings';
  execute $policy$
    create policy "Approved users can read score_settings"
      on public.score_settings for select to authenticated
      using ((select public.is_approved_user()))
  $policy$;
  execute $policy$
    create policy "Approved users can update score_settings"
      on public.score_settings for update to authenticated
      using ((select public.is_approved_user()))
      with check ((select public.is_approved_user()))
  $policy$;
end $$;
