-- Run once in the Supabase SQL Editor to add review text to member ratings.

begin;

alter table public.title_ratings
  add column if not exists review text;

update public.title_ratings
set review = null
where review is not null and char_length(btrim(review)) = 0;

alter table public.title_ratings
  drop constraint if exists title_ratings_review_check;

alter table public.title_ratings
  add constraint title_ratings_review_check
  check (review is null or char_length(btrim(review)) > 0);

commit;
