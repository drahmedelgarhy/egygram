-- Egygram Phase 4 (Part 2): Ranked Feed RPC & Strict RLS Policies

-- 1. Feed Ranking & Cursor Pagination RPC
create or replace function public.get_ranked_feed(
  p_mood text default 'all',
  p_limit int default 15,
  p_cursor_score double precision default null,
  p_cursor_id uuid default null
)
returns table (
  id uuid,
  author_type text,
  author_id uuid,
  author_user_id uuid,
  kind text,
  body text,
  media_urls text[],
  location text,
  likes_count int,
  comments_count int,
  gifts_stars_total int,
  campaign_id uuid,
  created_at timestamptz,
  author_name text,
  author_handle text,
  author_avatar text,
  author_verified boolean,
  page_category text,
  liked_by_me boolean,
  saved_by_me boolean,
  rank_score double precision
)
language sql
stable
security invoker
set search_path = public
as $$
  with viewer as (
    select auth.uid() as uid
  ),
  scored as (
    select
      p.id,
      p.author_type,
      p.author_id,
      p.author_user_id,
      p.kind,
      p.body,
      p.media_urls,
      p.location,
      p.likes_count,
      p.comments_count,
      p.gifts_stars_total,
      p.campaign_id,
      p.created_at,
      coalesce(pg.name, pr.full_name, 'عضو Egygram') as author_name,
      coalesce(pg.handle, pr.handle, 'egygram.user') as author_handle,
      coalesce(pg.avatar_url, pr.avatar_url) as author_avatar,
      coalesce(pg.verified, pr.verified, false) as author_verified,
      pg.category as page_category,
      (v.uid is not null and exists (
        select 1 from public.post_likes pl
        where pl.post_id = p.id and pl.user_id = v.uid
      )) as liked_by_me,
      (v.uid is not null and exists (
        select 1 from public.post_saves ps
        where ps.post_id = p.id and ps.user_id = v.uid
      )) as saved_by_me,
      (
        100.0 / (1.0 + greatest(0.0, extract(epoch from (now() - p.created_at)) / 3600.0) / 12.0)
        + case
            when v.uid is not null and exists (
              select 1 from public.follows f
              where f.follower_id = v.uid
                and f.target_type = p.author_type
                and f.target_id = p.author_id
            ) then 35.0
            else 0.0
          end
        + case when v.uid is not null and p.author_user_id = v.uid then 20.0 else 0.0 end
        + ln(1.0 + greatest(0, p.likes_count) * 2.0 + greatest(0, p.comments_count) * 3.0 + greatest(0, p.gifts_stars_total)) * 10.0
      )::double precision as rank_score
    from public.posts p
    cross join viewer v
    left join public.profiles pr on p.author_type = 'profile' and pr.id = p.author_id
    left join public.pages pg on p.author_type = 'page' and pg.id = p.author_id
    where
      coalesce(p_mood, 'all') = 'all'
      or (p_mood = 'following' and v.uid is not null and (
        p.author_user_id = v.uid
        or exists (
          select 1 from public.follows f
          where f.follower_id = v.uid
            and f.target_type = p.author_type
            and f.target_id = p.author_id
        )
      ))
      or (p_mood = 'text' and p.kind = 'text')
      or (p_mood = 'pages' and p.author_type = 'page')
      or (p_mood = 'sponsored' and p.kind = 'ad')
  )
  select
    s.id,
    s.author_type,
    s.author_id,
    s.author_user_id,
    s.kind,
    s.body,
    s.media_urls,
    s.location,
    s.likes_count,
    s.comments_count,
    s.gifts_stars_total,
    s.campaign_id,
    s.created_at,
    s.author_name,
    s.author_handle,
    s.author_avatar,
    s.author_verified,
    s.page_category,
    s.liked_by_me,
    s.saved_by_me,
    s.rank_score
  from scored s
  where
    p_cursor_score is null
    or s.rank_score < p_cursor_score
    or (s.rank_score = p_cursor_score and p_cursor_id is not null and s.id < p_cursor_id)
  order by s.rank_score desc, s.created_at desc, s.id desc
  limit least(greatest(coalesce(p_limit, 15), 1), 50);
$$;

revoke all on function public.get_ranked_feed(text, int, double precision, uuid) from public;
grant execute on function public.get_ranked_feed(text, int, double precision, uuid) to anon, authenticated;

-- 2. Row-Level Security (RLS)
alter table public.posts enable row level security;
alter table public.post_likes enable row level security;
alter table public.post_saves enable row level security;
alter table public.comments enable row level security;
alter table public.stories enable row level security;
alter table public.story_views enable row level security;
alter table public.reels enable row level security;
alter table public.reel_likes enable row level security;
alter table public.reel_comments enable row level security;

create policy "Posts are viewable by everyone"
  on public.posts for select
  to anon, authenticated
  using (true);

create policy "Users can create posts as self or managed page"
  on public.posts for insert
  to authenticated
  with check (
    author_user_id = (select auth.uid())
    and (
      (author_type = 'profile' and author_id = (select auth.uid()))
      or (author_type = 'page' and public.can_publish_as_page(author_id, (select auth.uid())))
    )
  );

create policy "Authors or page managers can update posts"
  on public.posts for update
  to authenticated
  using (
    author_user_id = (select auth.uid())
    or (author_type = 'page' and public.is_page_manager(author_id, (select auth.uid())))
  )
  with check (
    author_user_id = (select auth.uid())
    or (author_type = 'page' and public.is_page_manager(author_id, (select auth.uid())))
  );

create policy "Authors or page managers can delete posts"
  on public.posts for delete
  to authenticated
  using (
    author_user_id = (select auth.uid())
    or (author_type = 'page' and public.is_page_manager(author_id, (select auth.uid())))
  );

create policy "Post likes are viewable by everyone"
  on public.post_likes for select
  to anon, authenticated
  using (true);

create policy "Users can like posts as themselves"
  on public.post_likes for insert
  to authenticated
  with check (user_id = (select auth.uid()));

create policy "Users can unlike their own likes"
  on public.post_likes for delete
  to authenticated
  using (user_id = (select auth.uid()));

create policy "Users can view own saved posts"
  on public.post_saves for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "Users can save posts"
  on public.post_saves for insert
  to authenticated
  with check (user_id = (select auth.uid()));

create policy "Users can unsave posts"
  on public.post_saves for delete
  to authenticated
  using (user_id = (select auth.uid()));

create policy "Comments are viewable by everyone"
  on public.comments for select
  to anon, authenticated
  using (true);

create policy "Authenticated users can add comments"
  on public.comments for insert
  to authenticated
  with check (author_id = (select auth.uid()));

create policy "Users can delete own comments"
  on public.comments for delete
  to authenticated
  using (author_id = (select auth.uid()));

create policy "Active or highlighted stories are viewable"
  on public.stories for select
  to anon, authenticated
  using (
    expires_at > now()
    or is_highlighted = true
    or author_user_id = (select auth.uid())
  );

create policy "Users can publish stories as self or managed page"
  on public.stories for insert
  to authenticated
  with check (
    author_user_id = (select auth.uid())
    and (
      (author_type = 'profile' and author_id = (select auth.uid()))
      or (author_type = 'page' and public.can_publish_as_page(author_id, (select auth.uid())))
    )
  );

create policy "Authors or page managers can delete stories"
  on public.stories for delete
  to authenticated
  using (
    author_user_id = (select auth.uid())
    or (author_type = 'page' and public.is_page_manager(author_id, (select auth.uid())))
  );

create policy "Story views visible to viewer or story author"
  on public.story_views for select
  to authenticated
  using (
    viewer_id = (select auth.uid())
    or exists (
      select 1 from public.stories s
      where s.id = story_id and s.author_user_id = (select auth.uid())
    )
  );

create policy "Users can record own story views"
  on public.story_views for insert
  to authenticated
  with check (viewer_id = (select auth.uid()));

create policy "Reels are viewable by everyone"
  on public.reels for select
  to anon, authenticated
  using (true);

create policy "Users can publish reels as self or managed page"
  on public.reels for insert
  to authenticated
  with check (
    author_user_id = (select auth.uid())
    and (
      (author_type = 'profile' and author_id = (select auth.uid()))
      or (author_type = 'page' and public.can_publish_as_page(author_id, (select auth.uid())))
    )
  );

create policy "Authors or page managers can delete reels"
  on public.reels for delete
  to authenticated
  using (
    author_user_id = (select auth.uid())
    or (author_type = 'page' and public.is_page_manager(author_id, (select auth.uid())))
  );

create policy "Reel likes are viewable by everyone"
  on public.reel_likes for select
  to anon, authenticated
  using (true);

create policy "Users can like reels"
  on public.reel_likes for insert
  to authenticated
  with check (user_id = (select auth.uid()));

create policy "Users can unlike reels"
  on public.reel_likes for delete
  to authenticated
  using (user_id = (select auth.uid()));

create policy "Reel comments are viewable by everyone"
  on public.reel_comments for select
  to anon, authenticated
  using (true);

create policy "Users can add reel comments"
  on public.reel_comments for insert
  to authenticated
  with check (author_id = (select auth.uid()));

create policy "Users can delete own reel comments"
  on public.reel_comments for delete
  to authenticated
  using (author_id = (select auth.uid()));
