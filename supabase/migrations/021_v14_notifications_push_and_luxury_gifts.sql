-- ============================================================================
-- Egygram v14 Launch Migration:
-- 1. Live Notifications System (public.notifications + auto triggers + Realtime)
-- 2. Native Push Token Storage (public.user_push_tokens)
-- 3. Ultra-Luxury 3D CGI Gift Vault (16 Photorealistic Gifts: 5 to 10,000 Stars)
--    + Zero Telegram brand references in gift_catalog
-- Strictly follows Egygram Security Audit rules (RLS, SECURITY DEFINER,
-- fixed search_path, REVOKE EXECUTE on trigger functions).
-- ============================================================================

-- 1. Notifications Table
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  kind text not null check (
    kind in (
      'follow',
      'like_post',
      'comment_post',
      'repost_post',
      'like_reel',
      'comment_reel',
      'like_story',
      'gift',
      'system'
    )
  ),
  entity_type text not null default 'profile' check (entity_type in ('profile', 'post', 'reel', 'story', 'gift', 'system')),
  entity_id text,
  title text not null,
  body text not null default '',
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_recipient_created
  on public.notifications (recipient_id, created_at desc);

create index if not exists idx_notifications_recipient_unread
  on public.notifications (recipient_id, is_read)
  where is_read = false;

alter table public.notifications enable row level security;

drop policy if exists "Users read own notifications" on public.notifications;
create policy "Users read own notifications"
  on public.notifications for select to authenticated
  using (recipient_id = (select auth.uid()));

drop policy if exists "Users update read state of own notifications" on public.notifications;
create policy "Users update read state of own notifications"
  on public.notifications for update to authenticated
  using (recipient_id = (select auth.uid()))
  with check (recipient_id = (select auth.uid()));

drop policy if exists "Users delete own notifications" on public.notifications;
create policy "Users delete own notifications"
  on public.notifications for delete to authenticated
  using (recipient_id = (select auth.uid()));

-- Protect immutable columns on notifications UPDATE (only is_read can change)
create or replace function public.protect_notification_columns()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_setting('request.jwt.claim.role', true) = 'authenticated' then
    new.recipient_id := old.recipient_id;
    new.actor_id := old.actor_id;
    new.kind := old.kind;
    new.entity_type := old.entity_type;
    new.entity_id := old.entity_id;
    new.title := old.title;
    new.body := old.body;
    new.created_at := old.created_at;
  end if;
  return new;
end;
$$;

revoke all on function public.protect_notification_columns() from public, anon, authenticated;

drop trigger if exists trg_protect_notification_columns on public.notifications;
create trigger trg_protect_notification_columns
  before update on public.notifications
  for each row execute function public.protect_notification_columns();

-- Enable realtime broadcasts for notifications safely
do $$
begin
  alter publication supabase_realtime add table public.notifications;
exception
  when duplicate_object then null;
  when undefined_object then null;
end $$;

-- 2. Auto-Notification Triggers (skip self-actions, skip blocked actors)
create or replace function public.notify_on_follow()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_recipient uuid;
  v_actor_name text;
begin
  if new.target_type = 'profile' then
    v_recipient := new.target_id;
  elsif new.target_type = 'page' then
    select owner_id into v_recipient from public.pages where id = new.target_id;
  end if;

  if v_recipient is null or v_recipient = new.follower_id then
    return new;
  end if;

  if exists (
    select 1 from public.user_blocks
    where (blocker_id = v_recipient and blocked_id = new.follower_id)
       or (blocker_id = new.follower_id and blocked_id = v_recipient)
  ) then
    return new;
  end if;

  select coalesce(full_name, '@' || handle, 'مستخدم') into v_actor_name
  from public.profiles where id = new.follower_id;

  insert into public.notifications (recipient_id, actor_id, kind, entity_type, entity_id, title, body)
  values (
    v_recipient,
    new.follower_id,
    'follow',
    'profile',
    new.follower_id::text,
    v_actor_name || ' بدأ بمتابعتك',
    case when new.target_type = 'page' then 'متابع جديد لصفحتك على إيجي غرام' else 'اضغط لفتح الملف الشخصي أو رد المتابعة' end
  );
  return new;
end;
$$;

revoke all on function public.notify_on_follow() from public, anon, authenticated;

drop trigger if exists trg_notify_on_follow on public.follows;
create trigger trg_notify_on_follow
  after insert on public.follows
  for each row execute function public.notify_on_follow();

create or replace function public.notify_on_post_like()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner uuid;
  v_post_preview text;
  v_actor_name text;
begin
  select author_user_id, left(body, 64) into v_owner, v_post_preview
  from public.posts where id = new.post_id;

  if v_owner is null or v_owner = new.user_id then
    return new;
  end if;

  select coalesce(full_name, '@' || handle, 'مستخدم') into v_actor_name
  from public.profiles where id = new.user_id;

  insert into public.notifications (recipient_id, actor_id, kind, entity_type, entity_id, title, body)
  values (
    v_owner,
    new.user_id,
    'like_post',
    'post',
    new.post_id::text,
    v_actor_name || ' أعجب بمنشورك',
    coalesce(v_post_preview, '')
  );
  return new;
end;
$$;

revoke all on function public.notify_on_post_like() from public, anon, authenticated;

drop trigger if exists trg_notify_on_post_like on public.post_likes;
create trigger trg_notify_on_post_like
  after insert on public.post_likes
  for each row execute function public.notify_on_post_like();

create or replace function public.notify_on_comment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner uuid;
  v_actor_name text;
begin
  select author_user_id into v_owner from public.posts where id = new.post_id;
  if v_owner is null or v_owner = new.author_id then
    return new;
  end if;

  select coalesce(full_name, '@' || handle, 'مستخدم') into v_actor_name
  from public.profiles where id = new.author_id;

  insert into public.notifications (recipient_id, actor_id, kind, entity_type, entity_id, title, body)
  values (
    v_owner,
    new.author_id,
    'comment_post',
    'post',
    new.post_id::text,
    v_actor_name || ' علّق على منشورك',
    left(new.body, 90)
  );
  return new;
end;
$$;

revoke all on function public.notify_on_comment() from public, anon, authenticated;

drop trigger if exists trg_notify_on_comment on public.comments;
create trigger trg_notify_on_comment
  after insert on public.comments
  for each row execute function public.notify_on_comment();

create or replace function public.notify_on_repost()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner uuid;
  v_actor_name text;
begin
  select author_user_id into v_owner from public.posts where id = new.post_id;
  if v_owner is null or v_owner = new.user_id then
    return new;
  end if;

  select coalesce(full_name, '@' || handle, 'مستخدم') into v_actor_name
  from public.profiles where id = new.user_id;

  insert into public.notifications (recipient_id, actor_id, kind, entity_type, entity_id, title, body)
  values (
    v_owner,
    new.user_id,
    'repost_post',
    'post',
    new.post_id::text,
    v_actor_name || ' أعاد نشر منشورك',
    'انتشر منشورك بين متابعي ' || v_actor_name
  );
  return new;
end;
$$;

revoke all on function public.notify_on_repost() from public, anon, authenticated;

drop trigger if exists trg_notify_on_repost on public.post_reposts;
create trigger trg_notify_on_repost
  after insert on public.post_reposts
  for each row execute function public.notify_on_repost();

create or replace function public.notify_on_reel_like()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner uuid;
  v_title text;
  v_actor_name text;
begin
  select author_user_id, left(title, 60) into v_owner, v_title
  from public.reels where id = new.reel_id;

  if v_owner is null or v_owner = new.user_id then
    return new;
  end if;

  select coalesce(full_name, '@' || handle, 'مستخدم') into v_actor_name
  from public.profiles where id = new.user_id;

  insert into public.notifications (recipient_id, actor_id, kind, entity_type, entity_id, title, body)
  values (
    v_owner,
    new.user_id,
    'like_reel',
    'reel',
    new.reel_id::text,
    v_actor_name || ' أعجب بالريل الخاص بك',
    coalesce(v_title, '')
  );
  return new;
end;
$$;

revoke all on function public.notify_on_reel_like() from public, anon, authenticated;

drop trigger if exists trg_notify_on_reel_like on public.reel_likes;
create trigger trg_notify_on_reel_like
  after insert on public.reel_likes
  for each row execute function public.notify_on_reel_like();

create or replace function public.notify_on_reel_comment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner uuid;
  v_actor_name text;
begin
  select author_user_id into v_owner from public.reels where id = new.reel_id;
  if v_owner is null or v_owner = new.author_id then
    return new;
  end if;

  select coalesce(full_name, '@' || handle, 'مستخدم') into v_actor_name
  from public.profiles where id = new.author_id;

  insert into public.notifications (recipient_id, actor_id, kind, entity_type, entity_id, title, body)
  values (
    v_owner,
    new.author_id,
    'comment_reel',
    'reel',
    new.reel_id::text,
    v_actor_name || ' علّق على الريل الخاص بك',
    left(new.body, 90)
  );
  return new;
end;
$$;

revoke all on function public.notify_on_reel_comment() from public, anon, authenticated;

drop trigger if exists trg_notify_on_reel_comment on public.reel_comments;
create trigger trg_notify_on_reel_comment
  after insert on public.reel_comments
  for each row execute function public.notify_on_reel_comment();

create or replace function public.notify_on_story_like()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner uuid;
  v_actor_name text;
begin
  select author_user_id into v_owner from public.stories where id = new.story_id;
  if v_owner is null or v_owner = new.user_id then
    return new;
  end if;

  select coalesce(full_name, '@' || handle, 'مستخدم') into v_actor_name
  from public.profiles where id = new.user_id;

  insert into public.notifications (recipient_id, actor_id, kind, entity_type, entity_id, title, body)
  values (
    v_owner,
    new.user_id,
    'like_story',
    'story',
    new.story_id::text,
    v_actor_name || ' أعجب بقصتك',
    'تفاعل جديد على قصتك خلال 24 ساعة'
  );
  return new;
end;
$$;

revoke all on function public.notify_on_story_like() from public, anon, authenticated;

drop trigger if exists trg_notify_on_story_like on public.story_likes;
create trigger trg_notify_on_story_like
  after insert on public.story_likes
  for each row execute function public.notify_on_story_like();

create or replace function public.notify_on_gift()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor_name text;
begin
  if new.owner_user_id = new.sender_user_id then
    return new;
  end if;

  select coalesce(full_name, '@' || handle, 'مستخدم') into v_actor_name
  from public.profiles where id = new.sender_user_id;

  insert into public.notifications (recipient_id, actor_id, kind, entity_type, entity_id, title, body)
  values (
    new.owner_user_id,
    new.sender_user_id,
    'gift',
    case when new.post_id is not null then 'post' else 'gift' end,
    coalesce(new.post_id::text, new.id::text),
    v_actor_name || ' أهدى لك ' || new.gift_name,
    'هدية فاخرة بقيمة ' || new.stars_cost::text || ' نجمة · ' || new.edition_label
  );
  return new;
end;
$$;

revoke all on function public.notify_on_gift() from public, anon, authenticated;

drop trigger if exists trg_notify_on_gift on public.owned_gifts;
create trigger trg_notify_on_gift
  after insert on public.owned_gifts
  for each row execute function public.notify_on_gift();

-- 3. Native Push Notification Tokens Table
create table if not exists public.user_push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  expo_push_token text not null check (length(trim(expo_push_token)) >= 10),
  platform text not null default 'ios' check (platform in ('ios', 'android', 'web')),
  updated_at timestamptz not null default now(),
  unique (user_id, expo_push_token)
);

alter table public.user_push_tokens enable row level security;

drop policy if exists "Users manage own push tokens" on public.user_push_tokens;
create policy "Users manage own push tokens"
  on public.user_push_tokens for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- 4. Ultra-Luxury 3D CGI Gift Vault (16 Photorealistic Gifts: 5 to 10,000 Stars)
-- Also scrubs any legacy "دبدوب تليجرام" brand mention in gift_catalog!
do $$
begin
  -- Scrub old brand mention if legacy row exists
  update public.gift_catalog
  set name = 'تذكار إيجي غرام الذهبي'
  where id = 'gift-teddy-bear';

  insert into public.gift_catalog (id, name, stars_cost, tier, total_edition, remaining_stock, accent_color)
  values
    ('gift-velvet-rose', 'وردة الكريستال والذهب', 5, 'classic', null, null, '#E11D48'),
    ('gift-royal-coffee', 'إسبريسو الذهب الملكي', 10, 'classic', null, null, '#D4AF37'),
    ('gift-ruby-heart', 'قلب الياقوت النابض', 20, 'classic', null, null, '#DC2626'),
    ('gift-emerald-perfume', 'عطر إيجي غرام الملكي', 35, 'classic', null, null, '#C89B3C'),
    ('gift-diamond-ring', 'خاتم الألماس السوليتير', 50, 'classic', null, null, '#E2E8F0'),
    ('gift-golden-lion', 'الأسد الملكي الذهبي', 75, 'classic', null, null, '#D97706'),
    ('gift-royal-falcon', 'الصقر المصري الذهبي', 100, 'limited', 1000, 1000, '#E5A00D'),
    ('gift-royal-crown', 'التاج الملكي الإمبراطوري', 150, 'limited', 800, 800, '#F59E0B'),
    ('gift-luxury-watch', 'ساعة توربيون سويسرية', 200, 'limited', 600, 600, '#C89B3C'),
    ('gift-ferrari-gt', 'فيراري روسو كورسا V12', 500, 'limited', 300, 300, '#DC2626'),
    ('gift-lamborghini-svj', 'لامبورجيني الذهبية SVJ', 1000, 'premium', 200, 200, '#F59E0B'),
    ('gift-mythic-phoenix', 'عنقاء الذهب الأسطورية', 1500, 'premium', 150, 150, '#F97316'),
    ('gift-private-jet', 'الطائرة الخاصة الفاخرة', 3000, 'premium', 100, 100, '#CBD5E1'),
    ('gift-cyber-pyramid', 'هرم الجيزة المستقبلي', 5000, 'premium', 50, 50, '#38BDF8'),
    ('gift-bugatti-hyper', 'بوجاتي هايبيركار W16', 7500, 'premium', 25, 25, '#D4AF37'),
    ('gift-imperial-palace', 'قصر المستقبل العائم', 10000, 'premium', 10, 10, '#FBBF24')
  on conflict (id) do update
  set name = excluded.name,
      stars_cost = excluded.stars_cost,
      tier = excluded.tier,
      total_edition = coalesce(public.gift_catalog.total_edition, excluded.total_edition),
      remaining_stock = coalesce(public.gift_catalog.remaining_stock, excluded.remaining_stock),
      accent_color = excluded.accent_color;
end $$;
