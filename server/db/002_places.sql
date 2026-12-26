create table public.places (
    id uuid primary key default gen_random_uuid(),
    geonames_id bigint unique,
    name text not null,
    type text not null check (type in ('city', 'park', 'other')),
    region text,
    country_code char(2) not null,
    latitude double precision not null check (latitude between -90 and 90),
    longitude double precision not null check (longitude between -180 and 180)
)