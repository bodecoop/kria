create table public.media (
    id uuid primary key default gen_random_uuid(),
    post_id uuid not null references public.posts (id) on delete cascade,
    expense_id uuid,
    media_type text not null default 'image' check (media_type in ('image', 'video')),
    path text not null unique, 
    caption text check (char_length(caption) <= 300),
    position integer not null default 0 check (position >= 0),
    created_at timestamptz not null default now(),

    -- The expense must be on the same post. Deleting it removes its photos too,
    constraint media_expense_on_same_post
    foreign key (expense_id, post_id) references public.expenses (id, post_id)
    on delete cascade,

  -- Stops someone pointing a row at a file from another person's post.
  constraint media_path_in_post_folder
    check (starts_with(path, post_id::text || '/')),
  constraint media_id_post_id_key unique (id, post_id)
);

-- Here rather than in 003 because media has to exist first
alter table public.posts
  add constraint posts_cover_on_same_post
  foreign key (cover_media_id, id) references public.media (id, post_id)
  on delete set null (cover_media_id);

create index media_post_id_idx on public.media (post_id, position);
create index media_expense_id_idx on public.media (expense_id);

-- A cover must be an image that isn't attached to an expense
create function public.check_cover_media()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  is_valid boolean;
begin
  -- stops the media row from changing while this post is being saved
  select m.media_type = 'image' and m.expense_id is null into is_valid
  from public.media m
  where m.id = new.cover_media_id
  for share;

  if not is_valid then
    raise exception 'Cover must be an image that is not attached to an expense'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger posts_check_cover_media
  before insert or update of cover_media_id on public.posts
  for each row
  when (new.cover_media_id is not null)
  execute function public.check_cover_media();

-- Same rule from the other side: a cover can't be attached to an expense later
create function public.check_media_not_cover()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.posts p
    where p.id = new.post_id and p.cover_media_id = new.id
  ) then
    raise exception 'This photo is the post cover, so it cannot be attached to an expense'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger media_check_not_cover
  before update of expense_id on public.media
  for each row
  when (new.expense_id is not null)
  execute function public.check_media_not_cover();

-- Grants
revoke all on public.media from anon, authenticated;
grant select on public.media to anon, authenticated;
grant insert (post_id, expense_id, media_type, path, caption, position)
  on public.media to authenticated;
grant update (expense_id, caption, position) on public.media to authenticated;
grant delete on public.media to authenticated;
grant all on public.media to service_role;

-- RLS
alter table public.media enable row level security;

create policy "Media follows its post, and its expense if it has one"
  on public.media for select to anon, authenticated
  using (
    (
      exists (select 1 from public.posts p where p.id = media.post_id)
      or exists (select 1 from public.post_feed f where f.id = media.post_id)
    )
    and (
      expense_id is null
      or exists (select 1 from public.expenses e where e.id = media.expense_id)
    )
  );

create policy "Users can add media to their own posts"
  on public.media for insert to authenticated
  with check (
    exists (
      select 1 from public.posts p
      where p.id = media.post_id
        and p.post_owner = (select auth.uid())
    )
  );

create policy "Users can update media on their own posts"
  on public.media for update to authenticated
  using (
    exists (
      select 1 from public.posts p
      where p.id = media.post_id
        and p.post_owner = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.posts p
      where p.id = media.post_id
        and p.post_owner = (select auth.uid())
    )
  );

create policy "Users can delete media on their own posts"
  on public.media for delete to authenticated
  using (
    exists (
      select 1 from public.posts p
      where p.id = media.post_id
        and p.post_owner = (select auth.uid())
    )
  );

-- Storage
insert into storage.buckets (id, name, public)
values ('post-media', 'post-media', false);

create policy "Files are readable if their media row is"
  on storage.objects for select to anon, authenticated
  using (
    bucket_id = 'post-media'
    and exists (select 1 from public.media m where m.path = objects.name)
  );

create policy "Users can see files in their own posts' folders"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'post-media'
    and exists (
      select 1 from public.posts p
      where p.id::text = (storage.foldername(objects.name))[1]
        and p.post_owner = (select auth.uid())
    )
  );

create policy "Users can upload to their own posts' folders"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'post-media'
    and exists (
      select 1 from public.posts p
      where p.id::text = (storage.foldername(objects.name))[1]
        and p.post_owner = (select auth.uid())
    )
  );

create policy "Users can delete files in their own posts' folders"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'post-media'
    and exists (
      select 1 from public.posts p
      where p.id::text = (storage.foldername(objects.name))[1]
        and p.post_owner = (select auth.uid())
    )
  );