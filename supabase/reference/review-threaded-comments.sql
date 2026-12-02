-- Run once in the Supabase SQL Editor to attach comment threads to reviews.
-- Existing review-copy comments are removed. Other threads are associated with
-- their author's review when possible, or the title's latest review. Threads
-- with no matching community review are attached to Pino's take.

begin;

delete from public.comments as comment
using public.title_ratings as rating
where comment.parent_comment_id is null
  and comment.title_id = rating.title_id
  and comment.user_id = rating.user_id
  and comment.body = rating.review
  and rating.review is not null;

alter table public.comments
  add column if not exists review_user_id uuid;

with recursive root_assignments as (
  select
    comment.id,
    comment.title_id,
    coalesce(author_review.user_id, latest_review.user_id) as review_user_id
  from public.comments as comment
  left join public.title_ratings as author_review
    on author_review.title_id = comment.title_id
    and author_review.user_id = comment.user_id
  left join lateral (
    select rating.user_id
    from public.title_ratings as rating
    where rating.title_id = comment.title_id
    order by rating.created_at desc, rating.user_id
    limit 1
  ) as latest_review on true
  where comment.parent_comment_id is null
),
comment_assignments as (
  select id, title_id, review_user_id
  from root_assignments

  union all

  select child.id, child.title_id, parent.review_user_id
  from public.comments as child
  join comment_assignments as parent
    on parent.id = child.parent_comment_id
    and parent.title_id = child.title_id
)
update public.comments as comment
set review_user_id = assignment.review_user_id
from comment_assignments as assignment
where comment.id = assignment.id;

alter table public.comments
  drop constraint if exists comments_parent_same_title_fkey;

alter table public.comments
  add constraint comments_review_title_fkey
  foreign key (title_id, review_user_id)
  references public.title_ratings (title_id, user_id)
  on delete cascade;

alter table public.comments
  add constraint comments_id_title_review_key
  unique (id, title_id, review_user_id);

alter table public.comments
  add constraint comments_parent_same_review_fkey
  foreign key (parent_comment_id, title_id, review_user_id)
  references public.comments (id, title_id, review_user_id)
  on delete cascade;

create index comments_review_thread_idx
  on public.comments (title_id, review_user_id, parent_comment_id, created_at, id);

commit;
