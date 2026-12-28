create table public.places (
    id uuid primary key default gen_random_uuid(),
    geonames_id bigint unique,
    name text not null,
    type text not null check (type in ('city', 'park', 'other')),
    region text,
    country_code char(2) not null,
    population bigint,
    latitude double precision not null check (latitude between -90 and 90),
    longitude double precision not null check (longitude between -180 and 180)
);

-- Helps with keyword search for places
create extension if not exists pg_trgm with schema extensions;

create index places_name_search_idx
  on public.places using gin (name extensions.gin_trgm_ops);

-- Grants (read-only for clients, only the server adds places)
revoke all on public.places from anon, authenticated;
grant select on public.places to anon, authenticated;
grant all on public.places to service_role;

-- RLS
alter table public.places enable row level security;

create policy "Anyone can view places"
  on public.places for select to anon, authenticated using (true);
