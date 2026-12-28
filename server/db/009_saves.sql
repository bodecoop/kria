create table public.boards (
    id uuid primary key default gen_random_uuid(),
    board_owner uuid not null references public.profiles (id) on delete cascade,
    title text not null check (char_length(trim(title)) between 1 and 50),
    created_at timestamptz not null default now(),

    constraint boards_owner_title_key unique (board_owner, title)
);

create table public.saves (
    board_id uuid not null references public.boards (id) on delete cascade,
    post_id uuid not null references public.posts (id) on delete cascade,
    created_at timestamptz not null default now(),

    primary key (board_id, post_id)
);

create index saves_post_id_idx on public.saves (post_id);

-- Grants
revoke all on public.boards, public.saves from anon, authenticated;
grant select, delete on public.boards to authenticated;
grant insert (board_owner, title) on public.boards to authenticated;
grant update (title) on public.boards to authenticated;
grant select, delete on public.saves to authenticated;
grant insert (board_id, post_id) on public.saves to authenticated;
grant all on public.boards, public.saves to service_role;

-- RLS boards
alter table public.boards enable row level security;

create policy "Users can view their own boards"
  on public.boards for select to authenticated
  using ((select auth.uid()) = board_owner);

create policy "Users can create their own boards"
  on public.boards for insert to authenticated
  with check ((select auth.uid()) = board_owner);

create policy "Users can rename their own boards"
  on public.boards for update to authenticated
  using ((select auth.uid()) = board_owner)
  with check ((select auth.uid()) = board_owner);

create policy "Users can delete their own boards"
  on public.boards for delete to authenticated
  using ((select auth.uid()) = board_owner);

-- RLS saves
alter table public.saves enable row level security;

create policy "Users can view saves on their own boards"
  on public.saves for select to authenticated
  using (
    exists (
      select 1 from public.boards b
      where b.id = saves.board_id
        and b.board_owner = (select auth.uid())
    )
  );

create policy "Users can save posts they can see to their own boards"
  on public.saves for insert to authenticated
  with check (
    exists (
      select 1 from public.boards b
      where b.id = saves.board_id
        and b.board_owner = (select auth.uid())
    )
    and public.can_view_post(post_id)
  );

create policy "Users can remove saves from their own boards"
  on public.saves for delete to authenticated
  using (
    exists (
      select 1 from public.boards b
      where b.id = saves.board_id
        and b.board_owner = (select auth.uid())
    )
  );