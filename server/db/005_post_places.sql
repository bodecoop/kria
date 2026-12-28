-- Every stop on the trip, in order, INCLUDING posts.destination in public.posts
create table public.post_places (
    post_id uuid not null references public.posts (id) on delete cascade,
    place_id uuid not null references public.places (id),
    position int not null check (position >= 1),
    primary key (post_id, position) deferrable initially immediate
);

create index post_places_place_id_idx on public.post_places (place_id);

-- Grants
revoke all on public.post_places from anon, authenticated;
grant select on public.post_places to anon, authenticated;
grant insert (post_id, place_id, position) on public.post_places to authenticated;
grant update (place_id, position) on public.post_places to authenticated;
grant delete on public.post_places to authenticated;
grant all on public.post_places to service_role;

-- RLS
alter table public.post_places enable row level security;

-- posts covers posts the user can see directly, post_feed adds anonymous ones
create policy "Post places follow their post's visibility"
  on public.post_places for select to anon, authenticated
  using (
    exists (select 1 from public.posts p where p.id = post_places.post_id)
    or exists (select 1 from public.post_feed f where f.id = post_places.post_id)
  );

create policy "Users can add places to their own posts"
  on public.post_places for insert to authenticated
  with check (
    exists (
      select 1 from public.posts p
      where p.id = post_places.post_id and p.post_owner = (select auth.uid())
    )
  );

create policy "Users can update places on their own posts"
  on public.post_places for update to authenticated
  using (
    exists (
      select 1 from public.posts p
      where p.id = post_places.post_id and p.post_owner = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.posts p
      where p.id = post_places.post_id and p.post_owner = (select auth.uid())
    )
  );

create policy "Users can remove places from their own posts"
  on public.post_places for delete to authenticated
  using (
    exists (
      select 1 from public.posts p
      where p.id = post_places.post_id and p.post_owner = (select auth.uid())
    )
  );
