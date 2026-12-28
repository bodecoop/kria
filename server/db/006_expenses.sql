create table public.expenses (
    id uuid primary key default gen_random_uuid(),
    post_id uuid not null references public.posts (id) on delete cascade,
    title text not null check (char_length(title) between 1 and 100),
    category text not null default 'other' check (category in ('travel', 'lodging', 'activities', 'food', 'other')),
    amount numeric(14, 2) not null check (amount >= 0),
    currency char(3) not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
    split text not null default 'individual' check (split in ('individual', 'group', 'partial')),
    split_count integer check (split_count >= 2),
    is_estimate boolean not null default false,
    -- optional
    expense_date date,
    expense_time time,
    location uuid references public.places (id),
    location_name text check(char_length(location_name) <= 100),
    description text check (char_length(description) <= 1000),
    rating numeric(3,2) check (rating between 0 and 5),
    created_at timestamptz not null default now(),

    constraint expenses_split_count_matches check ((split = 'partial') = (split_count is not null))
);

create index expenses_post_id_idx on public.expenses (post_id);

-- Grants
revoke all on public.expenses from anon, authenticated;
grant select on public.expenses to anon, authenticated;
grant insert (post_id, title, category, amount, currency, split, split_count,
              is_estimate, expense_date, expense_time, location, location_name,
              description, rating) on public.expenses to authenticated;
grant update (title, category, amount, currency, split, split_count,
              is_estimate, expense_date, expense_time, location, location_name,
              description, rating) on public.expenses to authenticated;
grant delete on public.expenses to authenticated;
grant all on public.expenses to service_role;

--RLS
alter table public.expenses enable row level security;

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

create policy "Users can create their own expenses" 
    on public.expenses for insert to authenticated with check (
        exists (
            select 1 from public.posts p where p.id = expenses.post_id and p.post_owner = (select auth.uid())
        )
    );

create policy "Users can update their own expenses"
    on public.expenses for update to authenticated using (
        exists (
            select 1 from public.posts p where p.id = expenses.post_id and p.post_owner = (select auth.uid())
        )
    ) with check (
        exists (
            select 1 from public.posts p where p.id = expenses.post_id and p.post_owner = (select auth.uid())
        )
    );    

create policy "Users can delete their own expenses"
    on public.expenses for delete to authenticated using (
        exists (
            select 1 from public.posts p where p.id = expenses.post_id and p.post_owner = (select auth.uid())
        )
    );

-- Views
create view public.post_category_totals as select 
        e.post_id, 
        e.category, 
        e.currency,
        round(sum(
            case e.split
                when 'individual' then e.amount
                when 'group' then e.amount / p.num_people
                when 'partial' then e.amount / e.split_count
            end
        ), 2) as per_person,
        bool_or(e.is_estimate) as has_estimate
    from public.expenses e
    join public.posts p on p.id = e.post_id
    where
        p.post_owner = (select auth.uid())
        or (p.is_published and p.visibility in ('public', 'anonymous'))
        or (
            p.is_published and p.visibility = 'followers' and exists (
                select 1 from public.follows f where (select auth.uid()) = f.follower_id and f.following_id = p.post_owner and f.status = 'accepted'
            )
        )
    group by e.post_id, e.category, e.currency;

revoke all on public.post_category_totals from anon, authenticated;
grant select on public.post_category_totals to anon, authenticated;
