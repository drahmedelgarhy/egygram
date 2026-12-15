-- Egygram Phase 5 (Part 2): Realtime Chat Security Helpers, Triggers, Atomic Star Unlock RPC & RLS

-- 1. Security Helpers
create or replace function public.is_thread_member(p_thread_id uuid, p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.threads
    where id = p_thread_id and owner_id = p_user_id
  )
  or exists (
    select 1 from public.thread_members
    where thread_id = p_thread_id and user_id = p_user_id
  );
$$;

revoke all on function public.is_thread_member(uuid, uuid) from public, anon;
grant execute on function public.is_thread_member(uuid, uuid) to authenticated;

create or replace function public.can_post_in_thread(p_thread_id uuid, p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.threads t
    where t.id = p_thread_id
      and (
        t.owner_id = p_user_id
        or (
          t.kind = 'channel'
          and exists (
            select 1 from public.thread_members tm
            where tm.thread_id = t.id
              and tm.user_id = p_user_id
              and tm.role in ('owner', 'moderator')
          )
        )
        or (
          t.kind in ('direct', 'group')
          and exists (
            select 1 from public.thread_members tm
            where tm.thread_id = t.id and tm.user_id = p_user_id
          )
        )
      )
  );
$$;

revoke all on function public.can_post_in_thread(uuid, uuid) from public, anon;
grant execute on function public.can_post_in_thread(uuid, uuid) to authenticated;

-- 2. Triggers
create or replace trigger trg_threads_updated_at
  before update on public.threads
  for each row execute function public.set_updated_at();

create or replace function public.handle_new_thread()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.thread_members (thread_id, user_id, role)
  values (new.id, new.owner_id, 'owner')
  on conflict (thread_id, user_id) do nothing;

  if new.kind = 'group' then
    insert into public.thread_topics (thread_id, slug, title)
    values
      (new.id, '#عام', 'عام'),
      (new.id, '#أفكار', 'أفكار ومقترحات')
    on conflict (thread_id, slug) do nothing;
  end if;

  return new;
end;
$$;

revoke all on function public.handle_new_thread() from public, anon, authenticated;

create or replace trigger trg_on_thread_created
  after insert on public.threads
  for each row execute function public.handle_new_thread();

create or replace function public.sync_thread_member_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    update public.threads
    set member_count = (select count(*) from public.thread_members where thread_id = new.thread_id)
    where id = new.thread_id;
    return new;
  elsif tg_op = 'DELETE' then
    update public.threads
    set member_count = greatest(1, (select count(*) from public.thread_members where thread_id = old.thread_id))
    where id = old.thread_id;
    return old;
  end if;
  return null;
end;
$$;

revoke all on function public.sync_thread_member_count() from public, anon, authenticated;

create or replace trigger trg_sync_thread_member_count
  after insert or delete on public.thread_members
  for each row execute function public.sync_thread_member_count();

create or replace function public.sync_message_views_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    update public.messages set views_count = views_count + 1 where id = new.message_id;
    return new;
  end if;
  return null;
end;
$$;

revoke all on function public.sync_message_views_count() from public, anon, authenticated;

create or replace trigger trg_sync_message_views_count
  after insert on public.message_views
  for each row execute function public.sync_message_views_count();

create or replace function public.touch_thread_on_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.threads set updated_at = now() where id = new.thread_id;
  return new;
end;
$$;

revoke all on function public.touch_thread_on_message() from public, anon, authenticated;

create or replace trigger trg_touch_thread_on_message
  after insert on public.messages
  for each row execute function public.touch_thread_on_message();

-- 3. Atomic RPCs
create or replace function public.unlock_star_message(p_message_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid;
  v_cost int;
  v_sender_id uuid;
  v_thread_id uuid;
  v_thread_owner_id uuid;
  v_thread_title text;
  v_recipient_id uuid;
  v_secret text;
  v_already boolean;
  v_payer_stars bigint;
  v_new_balance bigint;
begin
  v_uid := auth.uid();
  if v_uid is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  select m.locked_stars_cost, m.sender_id, m.thread_id, t.owner_id, t.title
  into v_cost, v_sender_id, v_thread_id, v_thread_owner_id, v_thread_title
  from public.messages m
  join public.threads t on t.id = m.thread_id
  where m.id = p_message_id;

  if v_thread_id is null then
    raise exception 'MESSAGE_NOT_FOUND';
  end if;

  select secret_body into v_secret
  from public.message_locked_secrets
  where message_id = p_message_id;

  if v_cost is null or v_cost <= 0 then
    return jsonb_build_object(
      'unlocked', true,
      'already_unlocked', true,
      'content', coalesce(v_secret, '')
    );
  end if;

  select exists (
    select 1 from public.channel_post_unlocks
    where message_id = p_message_id and user_id = v_uid
  ) into v_already;

  if v_already or v_uid = v_sender_id or v_uid = v_thread_owner_id then
    select stars_balance into v_payer_stars
    from public.wallet_accounts
    where user_id = v_uid;

    return jsonb_build_object(
      'unlocked', true,
      'already_unlocked', true,
      'content', coalesce(v_secret, ''),
      'new_stars_balance', coalesce(v_payer_stars, 0)
    );
  end if;

  select stars_balance into v_payer_stars
  from public.wallet_accounts
  where user_id = v_uid
  for update;

  if v_payer_stars is null or v_payer_stars < v_cost then
    raise exception 'INSUFFICIENT_STARS';
  end if;

  v_new_balance := v_payer_stars - v_cost;
  update public.wallet_accounts
  set stars_balance = v_new_balance
  where user_id = v_uid;

  v_recipient_id := coalesce(v_thread_owner_id, v_sender_id);
  if v_recipient_id <> v_uid then
    insert into public.wallet_accounts (user_id, stars_balance)
    values (v_recipient_id, v_cost)
    on conflict (user_id) do update
    set stars_balance = public.wallet_accounts.stars_balance + v_cost;

    insert into public.ledger_entries (
      account_user_id,
      bucket,
      delta_amount,
      reference_type,
      reference_id,
      idempotency_key,
      description
    )
    values (
      v_recipient_id,
      'stars',
      v_cost,
      'channel_post_unlock_credit',
      p_message_id::text,
      'unlock_credit:' || p_message_id::text || ':' || v_uid::text,
      'عائد فتح منشور حصري في ' || coalesce(v_thread_title, 'القناة')
    )
    on conflict (idempotency_key) do nothing;
  end if;

  insert into public.ledger_entries (
    account_user_id,
    bucket,
    delta_amount,
    reference_type,
    reference_id,
    idempotency_key,
    description
  )
  values (
    v_uid,
    'stars',
    -v_cost,
    'channel_post_unlock',
    p_message_id::text,
    'unlock_debit:' || p_message_id::text || ':' || v_uid::text,
    'فتح محتوى حصري في ' || coalesce(v_thread_title, 'القناة')
  )
  on conflict (idempotency_key) do nothing;

  insert into public.channel_post_unlocks (message_id, user_id, stars_paid)
  values (p_message_id, v_uid, v_cost)
  on conflict (message_id, user_id) do nothing;

  return jsonb_build_object(
    'unlocked', true,
    'already_unlocked', false,
    'content', coalesce(v_secret, ''),
    'stars_paid', v_cost,
    'new_stars_balance', v_new_balance
  );
end;
$$;

revoke all on function public.unlock_star_message(uuid) from public, anon;
grant execute on function public.unlock_star_message(uuid) to authenticated;

create or replace function public.start_direct_thread(p_target_handle text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid;
  v_clean text;
  v_target_id uuid;
  v_target_name text;
  v_target_avatar text;
  v_existing_id uuid;
  v_new_id uuid;
begin
  v_uid := auth.uid();
  if v_uid is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  v_clean := lower(regexp_replace(coalesce(trim(p_target_handle), ''), '^@', ''));
  select p.id, p.full_name, p.avatar_url
  into v_target_id, v_target_name, v_target_avatar
  from public.profiles p
  where lower(p.handle) = v_clean
  limit 1;

  if v_target_id is null then
    raise exception 'TARGET_NOT_FOUND';
  end if;

  if v_target_id = v_uid then
    raise exception 'CANNOT_DM_SELF';
  end if;

  select t.id into v_existing_id
  from public.threads t
  join public.thread_members m1 on m1.thread_id = t.id and m1.user_id = v_uid
  join public.thread_members m2 on m2.thread_id = t.id and m2.user_id = v_target_id
  where t.kind = 'direct'
  limit 1;

  if v_existing_id is not null then
    return v_existing_id;
  end if;

  insert into public.threads (kind, title, description, avatar_url, owner_id, member_count)
  values ('direct', v_target_name, '@' || v_clean, v_target_avatar, v_uid, 2)
  returning id into v_new_id;

  insert into public.thread_members (thread_id, user_id, role)
  values (v_new_id, v_target_id, 'member')
  on conflict (thread_id, user_id) do nothing;

  return v_new_id;
end;
$$;

revoke all on function public.start_direct_thread(text) from public, anon;
grant execute on function public.start_direct_thread(text) to authenticated;

-- 4. Row-Level Security (RLS)
alter table public.threads enable row level security;
alter table public.thread_members enable row level security;
alter table public.thread_topics enable row level security;
alter table public.messages enable row level security;
alter table public.message_locked_secrets enable row level security;
alter table public.channel_post_unlocks enable row level security;
alter table public.message_reactions enable row level security;
alter table public.message_views enable row level security;

-- threads
create policy "Public communities or member threads are viewable"
  on public.threads for select
  to anon, authenticated
  using (
    kind in ('group', 'channel')
    or owner_id = (select auth.uid())
    or public.is_thread_member(id, (select auth.uid()))
  );

create policy "Authenticated users can create threads"
  on public.threads for insert
  to authenticated
  with check (owner_id = (select auth.uid()));

create policy "Thread owners can update threads"
  on public.threads for update
  to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "Thread owners can delete threads"
  on public.threads for delete
  to authenticated
  using (owner_id = (select auth.uid()));

-- thread_members
create policy "Thread members visible to participants"
  on public.thread_members for select
  to authenticated
  using (
    user_id = (select auth.uid())
    or public.is_thread_member(thread_id, (select auth.uid()))
  );

create policy "Users can join public communities or owners can add members"
  on public.thread_members for insert
  to authenticated
  with check (
    (
      user_id = (select auth.uid())
      and role in ('member', 'subscriber')
      and exists (
        select 1 from public.threads t
        where t.id = thread_id and t.kind in ('group', 'channel')
      )
    )
    or exists (
      select 1 from public.threads t
      where t.id = thread_id and t.owner_id = (select auth.uid())
    )
  );

create policy "Users can update own membership"
  on public.thread_members for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Users can leave or owners can remove non-owners"
  on public.thread_members for delete
  to authenticated
  using (
    (user_id = (select auth.uid()) and role <> 'owner')
    or (
      role <> 'owner'
      and exists (
        select 1 from public.threads t
        where t.id = thread_id and t.owner_id = (select auth.uid())
      )
    )
  );

-- thread_topics
create policy "Thread topics are viewable by everyone"
  on public.thread_topics for select
  to anon, authenticated
  using (true);

create policy "Authorized members can create group topics"
  on public.thread_topics for insert
  to authenticated
  with check (public.can_post_in_thread(thread_id, (select auth.uid())));

-- messages
create policy "Community or member messages are viewable"
  on public.messages for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.threads t
      where t.id = thread_id
        and (
          t.kind in ('group', 'channel')
          or public.is_thread_member(t.id, (select auth.uid()))
        )
    )
  );

create policy "Authorized users can send messages"
  on public.messages for insert
  to authenticated
  with check (
    sender_id = (select auth.uid())
    and public.can_post_in_thread(thread_id, (select auth.uid()))
  );

create policy "Senders can delete own messages"
  on public.messages for delete
  to authenticated
  using (sender_id = (select auth.uid()));

-- message_locked_secrets (zero-leak: only author, thread owner, or paid unlockers)
create policy "Locked secrets readable only after unlock or by owner"
  on public.message_locked_secrets for select
  to authenticated
  using (
    exists (
      select 1
      from public.messages m
      join public.threads t on t.id = m.thread_id
      where m.id = message_id
        and (
          m.sender_id = (select auth.uid())
          or t.owner_id = (select auth.uid())
          or exists (
            select 1 from public.channel_post_unlocks u
            where u.message_id = m.id and u.user_id = (select auth.uid())
          )
        )
    )
  );

create policy "Message senders can store locked secret body"
  on public.message_locked_secrets for insert
  to authenticated
  with check (
    exists (
      select 1 from public.messages m
      where m.id = message_id and m.sender_id = (select auth.uid())
    )
  );

-- channel_post_unlocks (read-only to owner; writes strictly via unlock_star_message RPC)
create policy "Users can view own unlocked posts"
  on public.channel_post_unlocks for select
  to authenticated
  using (user_id = (select auth.uid()));

-- message_reactions
create policy "Message reactions are viewable by everyone"
  on public.message_reactions for select
  to anon, authenticated
  using (true);

create policy "Users can react to messages"
  on public.message_reactions for insert
  to authenticated
  with check (user_id = (select auth.uid()));

create policy "Users can remove own reactions"
  on public.message_reactions for delete
  to authenticated
  using (user_id = (select auth.uid()));

-- message_views
create policy "Users can read own message views"
  on public.message_views for select
  to authenticated
  using (viewer_id = (select auth.uid()));

create policy "Users can record message views"
  on public.message_views for insert
  to authenticated
  with check (viewer_id = (select auth.uid()));
