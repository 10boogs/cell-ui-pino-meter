-- Applied manually through Supabase SQL Editor on 2026-11-27.
-- Retained as a reference; do not run it again.
-- It is not registered in Supabase CLI migration history.
--
-- Adds one half-slice rating per signed-in user and public threaded comments.
-- Copies each existing review body into a top-level comment and seeds each
-- title/user rating from their latest review. The duplicate test pair therefore
-- keeps the later 2.0 as its current rating; both bodies are retained.
-- The original public.reviews table is left unchanged as a rollback/reference.

begin;

create table public.title_ratings (
  title_id uuid not null references public.titles(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  rating numeric not null,
  created_at timestamptz not null default now(),
  constraint title_ratings_pkey primary key (title_id, user_id),
  constraint title_ratings_rating_check check (
    rating >= 0
    and rating <= 8
    and rating * 2 = floor(rating * 2)
  )
);

create index title_ratings_user_id_idx
  on public.title_ratings (user_id);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  title_id uuid not null references public.titles(id) on delete cascade,
  parent_comment_id uuid,
  user_id uuid references public.profiles(id) on delete set null,
  display_name text not null,
  body text not null,
  created_at timestamptz not null default now(),
  constraint comments_display_name_check check (
    char_length(btrim(display_name)) between 1 and 50
  ),
  constraint comments_body_check check (char_length(btrim(body)) > 0),
  constraint comments_id_title_id_key unique (id, title_id),
  constraint comments_parent_same_title_fkey
    foreign key (parent_comment_id, title_id)
    references public.comments(id, title_id)
    on delete cascade
);

create index comments_title_created_at_idx
  on public.comments (title_id, created_at, id);

create index comments_parent_created_at_idx
  on public.comments (parent_comment_id, created_at, id);

with ranked_reviews as (
  select
    title_id,
    user_id,
    rating,
    created_at,
    row_number() over (
      partition by title_id, user_id
      order by created_at desc, id desc
    ) as rating_order
  from public.reviews
)
insert into public.title_ratings (title_id, user_id, rating, created_at)
select title_id, user_id, rating, created_at
from ranked_reviews
where rating_order = 1;

insert into public.comments (title_id, user_id, display_name, body, created_at)
select
  reviews.title_id,
  reviews.user_id,
  profiles.display_name,
  reviews.body,
  reviews.created_at
from public.reviews as reviews
join public.profiles as profiles on profiles.id = reviews.user_id;

alter table public.title_ratings enable row level security;
alter table public.comments enable row level security;

revoke all on table public.title_ratings, public.comments
  from public, anon, authenticated;

grant select on table public.title_ratings to anon, authenticated;
grant insert, update on table public.title_ratings to authenticated;

grant select, insert on table public.comments to anon, authenticated;
grant delete on table public.comments to authenticated;

create policy title_ratings_read
  on public.title_ratings
  for select
  to anon, authenticated
  using (true);

create policy title_ratings_insert_own
  on public.title_ratings
  for insert
  to authenticated
  with check (user_id = auth.uid());

create policy title_ratings_update_own
  on public.title_ratings
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy comments_read
  on public.comments
  for select
  to anon, authenticated
  using (true);

create policy comments_insert_guest
  on public.comments
  for insert
  to anon
  with check (user_id is null);

create policy comments_insert_own
  on public.comments
  for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and exists (
      select 1
      from public.profiles
      where profiles.id = auth.uid()
        and profiles.display_name = comments.display_name
    )
  );

create policy comments_delete_admin
  on public.comments
  for delete
  to authenticated
  using (public.is_admin());

revoke update on table public.profiles from public, anon, authenticated;
revoke update (id, is_admin, display_name, created_at)
  on table public.profiles
  from public, anon, authenticated;
grant update (display_name) on table public.profiles to authenticated;

commit;
