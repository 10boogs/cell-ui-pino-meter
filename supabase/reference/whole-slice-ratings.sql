-- Run once in the Supabase SQL Editor to normalize existing active ratings.

begin;

update public.titles
set rating = greatest(1, least(8, round(rating)))
where rating <> greatest(1, least(8, round(rating)));

update public.title_ratings
set rating = greatest(1, least(8, round(rating)))
where rating <> greatest(1, least(8, round(rating)));

alter table public.titles
  drop constraint if exists titles_rating_whole_slices_check;

alter table public.titles
  add constraint titles_rating_whole_slices_check
  check (rating >= 1 and rating <= 8 and rating = trunc(rating));

alter table public.title_ratings
  drop constraint if exists title_ratings_rating_check;

alter table public.title_ratings
  drop constraint if exists title_ratings_rating_whole_slices_check;

alter table public.title_ratings
  add constraint title_ratings_rating_whole_slices_check
  check (rating >= 1 and rating <= 8 and rating = trunc(rating));

commit;
