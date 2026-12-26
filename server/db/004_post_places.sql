create table post_places (
    post_id uuid not null references public.posts (id) on delete cascade,
    place_id uuid not null references public.places (id),
    position int not null,
    primary key (post_id, position)
)