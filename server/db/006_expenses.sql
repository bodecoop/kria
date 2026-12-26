create table public.expenses (
    id uuid primary key default gen_random_uuid(),
    post_id uuid not null references public.posts (id) on delete cascade,
    title text not null check (char_length(title) between 1 and 100),
    category text not null default 'other' check (category in ('travel', 'lodging', 'activities', 'food', 'other'))
    amount numeric(9, 2) not null check (rating >= 0),
    currency char(3) not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
    split text not null default 'individual' check (split in ('individual', 'group', 'partial')),
    split_count integer check (split_count >= 2),
    is_estimate boolean not null default false,
    -- optional
    expense_date date,
    expense_time time,
    location uuid references public.places (id),
    location_name text check(char_length(location_name) <= 100)
    description text check (char_length(details) <= 1000),
    rating numberic(3,2) check (rating between 0 and 5),
    created_at timestamptz not null default now(),

    constraint expenses_split_count_matches check ((split = 'partial') = (split_count is not null))
)

create index expenses_post_id_idx on public.expenses (post_id);

-- Grants
-- TOOD
-- revoke all on public.expenses from anon, authenticated;
-- grant select on public.follows to authenticated;
-- grant insert (follower_id, following_id) on public.follows to authenticated;
-- grant update (status) on public.follows to authenticated;
-- grant all to public.follows to service_role;

--RLS
alter table public.follows enable row level security;

create policy "Expenses follow their post's visibility"
  on public.expenses for select to anon, authenticated
  using (
    exists (
      select 1 from public.posts p
      where p.id = expenses.post_id
        and (p.show_receipts or p.post_owner = (select auth.uid()))
    )
    or exists (
      select 1 from public.post_feed f
      where f.id = expenses.post_id
        and f.show_receipts
    )
  );

-- Functions 
-- TODO