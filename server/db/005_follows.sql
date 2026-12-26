create table public.follows (
    follower_id uuid not null references public.profiles (id) on delete cascade,
    following_id uuid not null references public.profiles (id) on delete cascade,
    status text not null default 'pending' check (status in ('pending', 'accepted')),
    created_at timestamptz not null default now(),

    primary key (follower_id, following_id),
    constraint follows_not_self check (follower_id != following_id)
)

-- Covers who follows user X (table covers everyone who user X follows)
create index follows_following_id_idx on public.follows (following_id);

-- Grants
revoke all on public.follows from anon, authenticated;
grant select, delete on public.follows to authenticated;
grant insert (follower_id, following_id) on public.follows to authenticated;
grant update (status) on public.follows to authenticated;
grant all to public.follows to service_role;

-- RLS
alter table public.follows enable row level security;

create policy "Users can view follows they are part of"
  on public.follows for select to authenticated
  using ((select auth.uid()) in (follower_id, following_id));

create policy "Users can request to follow others"
  on public.follows for insert to authenticated
  with check ((select auth.uid()) = follower_id);

create policy "Users can accept their own followers"
  on public.follows for update to authenticated
  using ((select auth.uid()) = following_id)
  with check ((select auth.uid()) = following_id);

create policy "Users can unfollow or remove a follower"
  on public.follows for delete to authenticated
  using ((select auth.uid()) in (follower_id, following_id));

-- Makes the 'followers' visibility option on posts work.
create policy "Followers can view following-only posts"
  on public.posts for select to authenticated
  using (
    is_published
    and visibility = 'followers'
    and not is_anonymous
    and exists (
      select 1 from public.follows f
      where f.follower_id = (select auth.uid())
        and f.following_id = posts.post_owner
        and f.status = 'accepted'
    )
  );

-- Figure out what status to set the follow reqest to
create function public.set_follow_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.profiles p
    where p.id = new.following_id and p.is_public
  ) then
    new.status = 'accepted';
  else
    new.status = 'pending';
  end if;
  return new;
end;
$$;

create trigger follows_set_status
  before insert on public.follows
  for each row execute function public.set_follow_status();

-- Accept all pending follows when profile goes to public
create function public.accept_pending_follows()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.follows
  set status = 'accepted'
  where following_id = new.id and status = 'pending';
  return new;
end;
$$;

create trigger profiles_went_public
  after update of is_public on public.profiles
  for each row
  when (new.is_public and not old.is_public)
  execute function public.accept_pending_follows();

-- Can a user see another user's follows
create function public.can_view_connections(target uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    (select auth.uid()) is not null
    and (
      target = (select auth.uid())
      or exists (
        select 1 from public.profiles p
        where p.id = target and p.is_public
      )
      or exists (
        select 1 from public.follows f
        where f.follower_id = (select auth.uid())
          and f.following_id = target
          and f.status = 'accepted'
      )
    );
$$;

-- The lists. Each checks the rule for the person whose list it is.
create function public.get_followers(target uuid)
returns table (id uuid, username text, display_name text, avatar_path text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.username, p.display_name, p.avatar_path
  from public.follows f
  join public.profiles p on p.id = f.follower_id
  where f.following_id = target
    and f.status = 'accepted'
    and public.can_view_connections(target)
  order by f.created_at desc;
$$;

create function public.get_following(target uuid)
returns table (id uuid, username text, display_name text, avatar_path text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.username, p.display_name, p.avatar_path
  from public.follows f
  join public.profiles p on p.id = f.following_id
  where f.follower_id = target
    and f.status = 'accepted'
    and public.can_view_connections(target)
  order by f.created_at desc;
$$;

-- Functions can be called by everyone unless you say otherwise.
revoke execute on function
  public.can_view_connections(uuid),
  public.get_followers(uuid),
  public.get_following(uuid)
from public, anon;

grant execute on function
  public.can_view_connections(uuid),
  public.get_followers(uuid),
  public.get_following(uuid)
to authenticated, service_role;