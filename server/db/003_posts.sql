create table public.posts (
    id uuid primary key default gen_random_uuid(),
    post_owner uuid not null references public.profiles (id) on delete cascade,
    is_published boolean not null default false, -- Draft, Completed
    visibility text not null default 'private' check (visibility in ('private', 'followers', 'public')), -- private, followers, public
    is_anonymous boolean not null default false,
    show_receipts boolean not null default true,
    -- trip details
    title text not null check (char_length(title) <= 50),
    destination uuid not null references public.places (id),
    start_date date not null,
    end_date date not null,
    num_people integer check (num_people >= 1),
    -- optional details
    description text check (char_length(description) <= 1000),
    departure_place uuid references public.places (id),
    rating numeric(3, 2) check (rating between 0 and 5),
    cover_photo text, -- Path to Supabase Storage
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),

    constraint posts_dates_in_order check (end_date >= start_date)
);

-- Indexes
create index posts_post_owner_idx  on public.posts (post_owner);
create index posts_destination_idx on public.posts (destination);
create index posts_feed_idx        on public.posts (created_at desc)
  where is_published and visibility = 'public';

-- Keep updated_at up to date
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger posts_set_updated_at
  before update on public.posts
  for each row execute function public.set_updated_at();

-- Grants
revoke all on public.posts from anon, authenticated;
grant select on public.posts to anon, authenticated;
grant insert (post_owner, is_published, visibility, is_anonymous, show_receipts,
              title, destination, start_date, end_date, num_people,
              departure_place, description, rating, cover_photo) on public.posts to authenticated;
grant update (is_published, visibility, is_anonymous, show_receipts,
              title, destination, start_date, end_date, num_people,
              departure_place, description, rating, cover_photo) on public.posts to authenticated;
grant delete on public.posts to authenticated;
grant all on public.posts to service_role;

-- RLS
alter table public.posts enable row level security;

create policy "Anyone can view public named posts"
    on public.posts for select to anon, authenticated using (is_published and visibility = 'public' and not is_anonymous);

create policy "Users can view their own posts"
    on public.posts for select to authenticated using ((select auth.uid()) = post_owner);

create policy "Users can create their own posts"
    on public.posts for insert to authenticated with check ((select auth.uid()) = post_owner);

create policy "Users can update their own posts"
    on public.posts for update to authenticated using ((select auth.uid()) = post_owner) with check ((select auth.uid()) = post_owner);

create policy "Users can delete their own posts"
    on public.posts for delete to authenticated using ((select auth.uid()) = post_owner);


-- Public feed: hides the owner of anonymous posts, uses WHERE clause as RLS
create view public.post_feed as
select
  id,
  case when is_anonymous then null else post_owner end as post_owner,
  is_anonymous, show_receipts, title, destination, start_date, end_date,
  num_people, departure_place, description, rating, cover_photo, created_at
from public.posts
where is_published and visibility = 'public';

revoke all on public.post_feed from anon, authenticated;
grant select on public.post_feed to anon, authenticated;