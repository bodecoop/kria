create table public.comments (
  id         uuid primary key default gen_random_uuid(),
  post_id    uuid not null references public.posts (id) on delete cascade,
  owner_id   uuid not null references public.profiles (id) on delete cascade,
  parent_id  uuid,
  body       text not null check (char_length(trim(body)) between 1 and 1000),
  created_at timestamptz not null default now(),

  -- A reply must be on the same post as the comment it answers.
  constraint comments_id_post_id_key unique (id, post_id),
  constraint comments_parent_on_same_post
    foreign key (parent_id, post_id) references public.comments (id, post_id)
    on delete cascade
);

create index comments_post_id_idx on public.comments (post_id, created_at);
create index comments_parent_id_idx on public.comments (parent_id);
create index comments_owner_id_idx on public.comments (owner_id);

create table public.comment_likes (
  comment_id uuid not null references public.comments (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);

create index comment_likes_user_id_idx on public.comment_likes (user_id);

-- Can the user view the post to begin with?
create function public.can_view_post(target uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.posts p
    where p.id = target
      and (
        p.post_owner = (select auth.uid())
        or (p.is_published and p.visibility in ('anonymous', 'public'))
        or (
          p.is_published
          and p.visibility = 'followers'
          and public.is_accepted_follower(p.post_owner)
        )
      )
  );
$$;

grant execute on function public.can_view_post(uuid)
  to anon, authenticated, service_role;


create view public.comment_feed as
select
  c.id,
  c.post_id,
  c.parent_id,
  case
    when p.visibility != 'anonymous'
      or c.owner_id != p.post_owner
      or c.owner_id = (select auth.uid())
      or public.is_accepted_follower(p.post_owner)
    then c.owner_id
  end as owner_id,
  c.owner_id = p.post_owner as is_post_owner, -- Bool for author of post
  c.body,
  c.created_at,
  (select count(*) from public.comment_likes l
    where l.comment_id = c.id) as like_count,
  exists (select 1 from public.comment_likes l
    where l.comment_id = c.id and l.user_id = (select auth.uid())) as liked_by_me -- Bool for already liked or not
from public.comments c
join public.posts p on p.id = c.post_id
where public.can_view_post(p.id);

-- Grants
revoke all on public.comments, public.comment_likes, public.comment_feed
  from anon, authenticated;
grant select on public.comment_feed to anon, authenticated;
grant select, delete on public.comments to authenticated;
grant insert (post_id, owner_id, parent_id, body) on public.comments to authenticated;
grant update (body) on public.comments to authenticated;
grant select, delete on public.comment_likes to authenticated;
grant insert (comment_id, user_id) on public.comment_likes to authenticated;
grant all on public.comments, public.comment_likes to service_role;

-- RLS comments
alter table public.comments enable row level security;

create policy "Users can view their own comments and those on their posts"
  on public.comments for select to authenticated
  using (
    (select auth.uid()) = owner_id
    or exists (
      select 1 from public.posts p
      where p.id = comments.post_id
        and p.post_owner = (select auth.uid())
    )
  );

create policy "Users can comment on posts they can see"
  on public.comments for insert to authenticated
  with check (
    (select auth.uid()) = owner_id
    and public.can_view_post(post_id)
  );

create policy "Users can edit their own comments"
  on public.comments for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create policy "Comment owners and post owners can delete comments"
  on public.comments for delete to authenticated
  using (
    (select auth.uid()) = owner_id
    or exists (
      select 1 from public.posts p
      where p.id = comments.post_id
        and p.post_owner = (select auth.uid())
    )
  );

-- RLS likes
alter table public.comment_likes enable row level security;

create policy "Users can view their own likes"
  on public.comment_likes for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can like comments they can see"
  on public.comment_likes for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.comment_feed f
      where f.id = comment_likes.comment_id
    )
  );

create policy "Users can remove their own likes"
  on public.comment_likes for delete to authenticated
  using ((select auth.uid()) = user_id);