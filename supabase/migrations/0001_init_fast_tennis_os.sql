-- Fast Tennis OS initial PostGIS schema.
-- Mirrors the live Supabase project (nawzndifhmcezdceqxer) so the repo stays in sync.

create extension if not exists postgis with schema extensions;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.cities (
  id uuid primary key default gen_random_uuid(),
  geoid text unique not null,
  name text not null,
  state_code char(2) not null,
  state_name text,
  county_name text,
  population integer,
  per_capita_income integer,
  median_household_income integer,
  census_year integer,
  latitude double precision,
  longitude double precision,
  location extensions.geography(point, 4326),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.tennis_facilities (
  id uuid primary key default gen_random_uuid(),
  external_id text,
  source text not null check (source in ('usta', 'osm', 'google_places', 'manual')),
  name text not null,
  facility_type text,
  address text,
  city text,
  state_code char(2),
  zip_code text,
  city_id uuid references public.cities(id) on delete set null,
  court_count integer,
  indoor_courts integer,
  outdoor_courts integer,
  surface_types text[],
  has_lights boolean,
  is_public boolean,
  website text,
  phone text,
  latitude double precision not null,
  longitude double precision not null,
  location extensions.geography(point, 4326),
  raw_metadata jsonb not null default '{}'::jsonb,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (source, external_id)
);

create table if not exists public.land_listings (
  id uuid primary key default gen_random_uuid(),
  source text not null,
  source_url text unique not null,
  title text not null,
  deal_type text not null default 'ground_lease' check (deal_type in ('ground_lease', 'lease', 'sale', 'sale_or_lease')),
  status text not null default 'active' check (status in ('active', 'under_review', 'shortlisted', 'rejected', 'archived')),
  address text,
  city text not null,
  state_code char(2) not null,
  zip_code text,
  city_id uuid references public.cities(id) on delete set null,
  acres numeric(10, 3),
  sqft integer,
  monthly_price_usd numeric(12, 2),
  sale_price_usd numeric(14, 2),
  price_raw text,
  zoning text,
  fits_courts_estimate integer,
  notes text,
  agent_name text,
  latitude double precision,
  longitude double precision,
  location extensions.geography(point, 4326),
  raw_metadata jsonb not null default '{}'::jsonb,
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.market_scores (
  id uuid primary key default gen_random_uuid(),
  city_id uuid unique not null references public.cities(id) on delete cascade,
  total_facilities integer not null default 0,
  total_courts integer not null default 0,
  usta_facilities integer not null default 0,
  active_land_listings integer not null default 0,
  people_per_court numeric(12, 2),
  opportunity_score numeric(5, 2),
  score_breakdown jsonb not null default '{}'::jsonb,
  computed_at timestamptz not null default now()
);

create table if not exists public.agent_runs (
  id uuid primary key default gen_random_uuid(),
  agent_name text not null,
  run_type text not null,
  region text,
  status text not null default 'completed' check (status in ('running', 'completed', 'failed')),
  items_found integer not null default 0,
  items_upserted integer not null default 0,
  summary text,
  metadata jsonb not null default '{}'::jsonb,
  started_at timestamptz not null default now(),
  finished_at timestamptz
);

create table if not exists public.approved_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text,
  created_at timestamptz not null default now()
);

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

create trigger trg_cities_updated_at
  before update on public.cities
  for each row execute function public.set_updated_at();

create trigger trg_tennis_facilities_updated_at
  before update on public.tennis_facilities
  for each row execute function public.set_updated_at();

create trigger trg_land_listings_updated_at
  before update on public.land_listings
  for each row execute function public.set_updated_at();

create index if not exists idx_cities_location on public.cities using gist (location);
create index if not exists idx_cities_state_income on public.cities (state_code, per_capita_income desc);

create index if not exists idx_tennis_facilities_location on public.tennis_facilities using gist (location);
create index if not exists idx_tennis_facilities_city_id on public.tennis_facilities (city_id);
create index if not exists idx_tennis_facilities_state_source on public.tennis_facilities (state_code, source);

create index if not exists idx_land_listings_location on public.land_listings using gist (location);
create index if not exists idx_land_listings_city_id on public.land_listings (city_id);
create index if not exists idx_land_listings_state_status_price on public.land_listings (state_code, status, monthly_price_usd);

create index if not exists idx_market_scores_opportunity on public.market_scores (opportunity_score desc);
create index if not exists idx_agent_runs_started_at on public.agent_runs (started_at desc);

alter table public.cities enable row level security;
alter table public.tennis_facilities enable row level security;
alter table public.land_listings enable row level security;
alter table public.market_scores enable row level security;
alter table public.agent_runs enable row level security;
alter table public.approved_users enable row level security;

create policy "Users can check own approved status"
  on public.approved_users for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Approved users can read cities"
  on public.cities for select to authenticated
  using ((select public.is_approved_user()));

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

create policy "Approved users can read market scores"
  on public.market_scores for select to authenticated
  using ((select public.is_approved_user()));

create policy "Approved users can read agent runs"
  on public.agent_runs for select to authenticated
  using ((select public.is_approved_user()));
