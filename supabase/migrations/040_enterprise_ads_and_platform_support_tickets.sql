-- Egygram v23: Enterprise Ads Manager & Platform Support Tickets Helpdesk
-- Covers:
-- 1. public.support_tickets & public.support_ticket_messages with strict cross-advertiser RLS
-- 2. Contextual linking to Ad Account, Ad Campaign, and Payment Intent (with IDOR validation)
-- 3. Multi-turn threaded replies, screenshot attachments, SLA priority levels, and private internal Admin notes
-- 4. Instant system notification to Advertiser/User when Support Admin replies + immutable Admin Audit Logs

-- 1. Support Tickets Master Table
create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  ticket_code text not null unique,
  created_by uuid not null references public.profiles(id) on delete cascade,
  ad_account_id uuid references public.ad_accounts(id) on delete set null,
  related_campaign_id uuid references public.ad_campaigns(id) on delete set null,
  related_payment_intent_id uuid references public.ad_payment_intents(id) on delete set null,
  source text not null default 'ads_manager'
    check (source in ('ads_manager', 'social_app')),
  category text not null default 'general'
    check (category in ('ad_campaign', 'billing_payment', 'policy_account', 'pixel_technical', 'general')),
  priority text not null default 'normal'
    check (priority in ('normal', 'high', 'urgent')),
  status text not null default 'open'
    check (status in ('open', 'in_progress', 'answered', 'resolved', 'closed')),
  subject text not null
    check (char_length(btrim(subject)) between 4 and 180),
  messages_count integer not null default 1
    check (messages_count >= 1),
  unread_by_user boolean not null default false,
  unread_by_admin boolean not null default true,
  assigned_admin_id uuid references public.profiles(id) on delete set null,
  last_reply_by_role text not null default 'user'
    check (last_reply_by_role in ('user', 'admin')),
  last_message_preview text not null default '',
  last_message_at timestamptz not null default timezone('utc', now()),
  resolved_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_support_tickets_created_by
  on public.support_tickets(created_by, last_message_at desc);

create index if not exists idx_support_tickets_ad_account
  on public.support_tickets(ad_account_id, last_message_at desc)
  where ad_account_id is not null;

create index if not exists idx_support_tickets_admin_queue
  on public.support_tickets(status, priority, last_message_at desc);

-- 2. Support Ticket Threaded Messages Table
create table if not exists public.support_ticket_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets(id) on delete cascade,
  sender_user_id uuid not null references public.profiles(id) on delete cascade,
  sender_role text not null default 'user'
    check (sender_role in ('user', 'admin')),
  is_internal_note boolean not null default false,
  body text not null
    check (char_length(btrim(body)) between 1 and 4000),
  attachment_url text not null default ''
    check (char_length(attachment_url) <= 600),
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_support_ticket_messages_ticket
  on public.support_ticket_messages(ticket_id, created_at asc);

-- 3. Strict Access Helper & Row-Level Security
create or replace function public.can_access_support_ticket(
  p_ticket_id uuid,
  p_user_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    p_user_id is not null and exists (
      select 1
      from public.support_tickets t
      where t.id = p_ticket_id
        and (
          public.is_platform_admin(p_user_id)
          or t.created_by = p_user_id
          or (
            t.ad_account_id is not null
            and public.get_ad_account_role(t.ad_account_id, p_user_id) in ('owner', 'admin', 'advertiser', 'analyst')
          )
        )
    ),
    false
  );
$$;

revoke all on function public.can_access_support_ticket(uuid, uuid) from public, anon;
grant execute on function public.can_access_support_ticket(uuid, uuid) to authenticated, service_role;

alter table public.support_tickets enable row level security;
alter table public.support_ticket_messages enable row level security;

drop policy if exists support_tickets_select_isolated on public.support_tickets;
create policy support_tickets_select_isolated
  on public.support_tickets
  for select
  to authenticated
  using (
    public.is_platform_admin(auth.uid())
    or created_by = auth.uid()
    or (
      ad_account_id is not null
      and public.get_ad_account_role(ad_account_id, auth.uid()) in ('owner', 'admin', 'advertiser', 'analyst')
    )
  );

drop policy if exists support_ticket_messages_select_isolated on public.support_ticket_messages;
create policy support_ticket_messages_select_isolated
  on public.support_ticket_messages
  for select
  to authenticated
  using (
    public.is_platform_admin(auth.uid())
    or (
      not is_internal_note
      and public.can_access_support_ticket(ticket_id, auth.uid())
    )
  );

-- 4. Create Support Ticket RPC (Validated, Rate-Limited, IDOR-Protected)
create or replace function public.create_support_ticket_v1(
  p_subject text,
  p_body text,
  p_category text default 'general',
  p_priority text default 'normal',
  p_source text default 'ads_manager',
  p_ad_account_id uuid default null,
  p_related_campaign_id uuid default null,
  p_related_payment_intent_id uuid default null,
  p_attachment_url text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_clean_subject text := btrim(coalesce(p_subject, ''));
  v_clean_body text := btrim(coalesce(p_body, ''));
  v_clean_attach text := btrim(coalesce(p_attachment_url, ''));
  v_category text := lower(btrim(coalesce(p_category, 'general')));
  v_priority text := lower(btrim(coalesce(p_priority, 'normal')));
  v_source text := lower(btrim(coalesce(p_source, 'ads_manager')));
  v_recent_count integer := 0;
  v_ticket_id uuid;
  v_ticket_code text;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if char_length(v_clean_subject) < 4 or char_length(v_clean_subject) > 180 then
    raise exception 'عنوان التذكرة يجب أن يكون بين 4 و 180 حرفاً';
  end if;

  if char_length(v_clean_body) < 6 or char_length(v_clean_body) > 4000 then
    raise exception 'تفاصيل الاستفسار يجب أن تكون بين 6 و 4000 حرف';
  end if;

  if v_clean_attach <> '' and (char_length(v_clean_attach) > 600 or v_clean_attach !~* '^https://') then
    raise exception 'رابط المرفق غير صالح';
  end if;

  if v_category not in ('ad_campaign', 'billing_payment', 'policy_account', 'pixel_technical', 'general') then
    v_category := 'general';
  end if;

  if v_priority not in ('normal', 'high', 'urgent') then
    v_priority := 'normal';
  end if;

  if v_source not in ('ads_manager', 'social_app') then
    v_source := 'ads_manager';
  end if;

  -- Anti-spam rate limit: max 10 tickets per 30 minutes per user
  select count(*)::integer
    into v_recent_count
  from public.support_tickets
  where created_by = v_uid
    and created_at >= (timezone('utc', now()) - interval '30 minutes');

  if v_recent_count >= 10 then
    raise exception 'لقد أرسلت عدداً كبيراً من التذاكر مؤخراً، يرجى الانتظار قليلاً أو الرد داخل تذكرتك المفتوحة.';
  end if;

  -- Verify Ad Account RBAC & prevent cross-advertiser IDOR on linked campaign / payment intent
  if p_ad_account_id is not null then
    if not coalesce(
      public.is_platform_admin(v_uid)
      or coalesce(public.get_ad_account_role(p_ad_account_id, v_uid), '') in ('owner', 'admin', 'advertiser', 'analyst'),
      false
    ) then
      raise exception 'Forbidden: no access to specified Ad Account';
    end if;

    if p_related_campaign_id is not null then
      if not exists (
        select 1 from public.ad_campaigns c
        where c.id = p_related_campaign_id
          and c.ad_account_id = p_ad_account_id
      ) then
        raise exception 'الحملة المحددة لا تتبع هذا الحساب الإعلاني';
      end if;
    end if;

    if p_related_payment_intent_id is not null then
      if not exists (
        select 1 from public.ad_payment_intents pi
        where pi.id = p_related_payment_intent_id
          and pi.ad_account_id = p_ad_account_id
      ) then
        raise exception 'عملية الدفع المحددة لا تتبع هذا الحساب الإعلاني';
      end if;
    end if;
  else
    if p_related_campaign_id is not null or p_related_payment_intent_id is not null then
      raise exception 'ربط حملة أو دفعة يتطلب تحديد الحساب الإعلاني';
    end if;
  end if;

  v_ticket_code := 'EGY-SUP-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  insert into public.support_tickets (
    ticket_code,
    created_by,
    ad_account_id,
    related_campaign_id,
    related_payment_intent_id,
    source,
    category,
    priority,
    status,
    subject,
    messages_count,
    unread_by_user,
    unread_by_admin,
    last_reply_by_role,
    last_message_preview,
    last_message_at
  )
  values (
    v_ticket_code,
    v_uid,
    p_ad_account_id,
    p_related_campaign_id,
    p_related_payment_intent_id,
    v_source,
    v_category,
    v_priority,
    'open',
    v_clean_subject,
    1,
    false,
    true,
    'user',
    left(v_clean_body, 180),
    timezone('utc', now())
  )
  returning id into v_ticket_id;

  insert into public.support_ticket_messages (
    ticket_id,
    sender_user_id,
    sender_role,
    is_internal_note,
    body,
    attachment_url
  )
  values (
    v_ticket_id,
    v_uid,
    'user',
    false,
    v_clean_body,
    v_clean_attach
  );

  if p_ad_account_id is not null then
    insert into public.ad_audit_logs (
      ad_account_id,
      actor_user_id,
      actor_role,
      action,
      entity_type,
      entity_id,
      metadata
    )
    values (
      p_ad_account_id,
      v_uid,
      coalesce(public.get_ad_account_role(p_ad_account_id, v_uid), 'user'),
      'support_ticket_created',
      'support_ticket',
      v_ticket_id::text,
      jsonb_build_object(
        'ticket_code', v_ticket_code,
        'category', v_category,
        'priority', v_priority
      )
    );
  end if;

  return jsonb_build_object(
    'ok', true,
    'ticket_id', v_ticket_id,
    'ticket_code', v_ticket_code
  );
end;
$$;

revoke all on function public.create_support_ticket_v1(text, text, text, text, text, uuid, uuid, uuid, text) from public, anon;
grant execute on function public.create_support_ticket_v1(text, text, text, text, text, uuid, uuid, uuid, text) to authenticated;

-- 5. Fetch Advertiser / User Support Tickets Bundle (with non-internal messages & linked context)
create or replace function public.get_user_support_tickets_v1(
  p_ad_account_id uuid default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_tickets jsonb;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if p_ad_account_id is not null then
    if not coalesce(
      public.is_platform_admin(v_uid)
      or coalesce(public.get_ad_account_role(p_ad_account_id, v_uid), '') in ('owner', 'admin', 'advertiser', 'analyst'),
      false
    ) then
      raise exception 'Forbidden: no access to specified Ad Account';
    end if;
  end if;

  select coalesce(
    jsonb_agg(row_to_json(q)::jsonb order by q.last_message_at desc),
    '[]'::jsonb
  )
  into v_tickets
  from (
    select
      t.id,
      t.ticket_code,
      t.created_by,
      t.ad_account_id,
      a.account_code as ad_account_code,
      a.business_name as ad_business_name,
      t.related_campaign_id,
      c.title as related_campaign_title,
      c.status as related_campaign_status,
      t.related_payment_intent_id,
      pi.amount_cents as related_payment_amount_cents,
      pi.currency as related_payment_currency,
      pi.provider as related_payment_provider,
      pi.status as related_payment_status,
      t.source,
      t.category,
      t.priority,
      t.status,
      t.subject,
      t.messages_count,
      t.unread_by_user,
      t.last_reply_by_role,
      t.last_message_preview,
      t.last_message_at,
      t.resolved_at,
      t.created_at,
      coalesce(
        (
          select jsonb_agg(
            jsonb_build_object(
              'id', m.id,
              'sender_user_id', m.sender_user_id,
              'sender_role', m.sender_role,
              'sender_name', case when m.sender_role = 'admin' then 'فريق دعم إيجي غرام' else coalesce(sp.full_name, 'معلن إيجي غرام') end,
              'sender_handle', coalesce(sp.handle, ''),
              'body', m.body,
              'attachment_url', m.attachment_url,
              'created_at', m.created_at
            )
            order by m.created_at asc
          )
          from public.support_ticket_messages m
          left join public.profiles sp on sp.id = m.sender_user_id
          where m.ticket_id = t.id
            and not m.is_internal_note
        ),
        '[]'::jsonb
      ) as messages
    from public.support_tickets t
    left join public.ad_accounts a on a.id = t.ad_account_id
    left join public.ad_campaigns c on c.id = t.related_campaign_id
    left join public.ad_payment_intents pi on pi.id = t.related_payment_intent_id
    where (
      (p_ad_account_id is not null and t.ad_account_id = p_ad_account_id)
      or (p_ad_account_id is null and t.created_by = v_uid)
    )
    limit 100
  ) q;

  return jsonb_build_object(
    'ok', true,
    'tickets', v_tickets
  );
end;
$$;

revoke all on function public.get_user_support_tickets_v1(uuid) from public, anon;
grant execute on function public.get_user_support_tickets_v1(uuid) to authenticated;

-- 6. Mark Ticket as Read RPC
create or replace function public.mark_support_ticket_read_v1(
  p_ticket_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if not public.can_access_support_ticket(p_ticket_id, v_uid) then
    raise exception 'Forbidden';
  end if;

  if public.is_platform_admin(v_uid) then
    update public.support_tickets
    set unread_by_admin = false
    where id = p_ticket_id and unread_by_admin = true;
  end if;

  update public.support_tickets
  set unread_by_user = false
  where id = p_ticket_id
    and unread_by_user = true
    and (
      created_by = v_uid
      or (
        ad_account_id is not null
        and public.get_ad_account_role(ad_account_id, v_uid) in ('owner', 'admin', 'advertiser', 'analyst')
      )
    );

  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.mark_support_ticket_read_v1(uuid) from public, anon;
grant execute on function public.mark_support_ticket_read_v1(uuid) to authenticated;

-- 7. User / Advertiser Follow-Up Reply RPC
create or replace function public.reply_support_ticket_user_v1(
  p_ticket_id uuid,
  p_body text,
  p_attachment_url text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_clean_body text := btrim(coalesce(p_body, ''));
  v_clean_attach text := btrim(coalesce(p_attachment_url, ''));
  v_ticket public.support_tickets%rowtype;
  v_next_status text;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if not public.can_access_support_ticket(p_ticket_id, v_uid) then
    raise exception 'Forbidden';
  end if;

  if char_length(v_clean_body) < 2 or char_length(v_clean_body) > 4000 then
    raise exception 'نص الرد يجب أن يكون بين حرفين و 4000 حرف';
  end if;

  if v_clean_attach <> '' and (char_length(v_clean_attach) > 600 or v_clean_attach !~* '^https://') then
    raise exception 'رابط المرفق غير صالح';
  end if;

  select * into v_ticket
  from public.support_tickets
  where id = p_ticket_id
  for update;

  if not found then
    raise exception 'Ticket not found';
  end if;

  v_next_status := case
    when v_ticket.status in ('answered', 'resolved', 'closed') then 'open'
    else v_ticket.status
  end;

  insert into public.support_ticket_messages (
    ticket_id,
    sender_user_id,
    sender_role,
    is_internal_note,
    body,
    attachment_url
  )
  values (
    p_ticket_id,
    v_uid,
    'user',
    false,
    v_clean_body,
    v_clean_attach
  );

  update public.support_tickets
  set
    status = v_next_status,
    messages_count = messages_count + 1,
    unread_by_admin = true,
    unread_by_user = false,
    last_reply_by_role = 'user',
    last_message_preview = left(v_clean_body, 180),
    last_message_at = timezone('utc', now()),
    resolved_at = case when v_next_status = 'open' then null else resolved_at end,
    updated_at = timezone('utc', now())
  where id = p_ticket_id;

  return jsonb_build_object(
    'ok', true,
    'status', v_next_status
  );
end;
$$;

revoke all on function public.reply_support_ticket_user_v1(uuid, text, text) from public, anon;
grant execute on function public.reply_support_ticket_user_v1(uuid, text, text) to authenticated;

-- 8. User Close / Reopen Ticket RPC
create or replace function public.update_support_ticket_status_user_v1(
  p_ticket_id uuid,
  p_action text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_act text := lower(btrim(coalesce(p_action, '')));
  v_next_status text;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if not public.can_access_support_ticket(p_ticket_id, v_uid) then
    raise exception 'Forbidden';
  end if;

  if v_act = 'resolve' or v_act = 'close' then
    v_next_status := 'resolved';
  elsif v_act = 'reopen' then
    v_next_status := 'open';
  else
    raise exception 'Invalid ticket action';
  end if;

  update public.support_tickets
  set
    status = v_next_status,
    resolved_at = case when v_next_status = 'resolved' then timezone('utc', now()) else null end,
    unread_by_admin = case when v_next_status = 'open' then true else unread_by_admin end,
    updated_at = timezone('utc', now())
  where id = p_ticket_id;

  return jsonb_build_object('ok', true, 'status', v_next_status);
end;
$$;

revoke all on function public.update_support_ticket_status_user_v1(uuid, text) from public, anon;
grant execute on function public.update_support_ticket_status_user_v1(uuid, text) to authenticated;

-- 9. Enterprise Admin Helpdesk Inbox RPC (Platform Admins Only)
create or replace function public.admin_get_support_tickets_v1(
  p_status text default 'all',
  p_category text default 'all',
  p_source text default 'all'
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_status text := lower(btrim(coalesce(p_status, 'all')));
  v_category text := lower(btrim(coalesce(p_category, 'all')));
  v_source text := lower(btrim(coalesce(p_source, 'all')));
  v_counts jsonb;
  v_tickets jsonb;
begin
  if v_uid is null or not public.is_platform_admin(v_uid) then
    raise exception 'Forbidden: Platform Admin privileges required';
  end if;

  select jsonb_build_object(
    'total', count(*)::integer,
    'open', count(*) filter (where status = 'open')::integer,
    'in_progress', count(*) filter (where status = 'in_progress')::integer,
    'answered', count(*) filter (where status = 'answered')::integer,
    'resolved', count(*) filter (where status in ('resolved', 'closed'))::integer,
    'unread_admin', count(*) filter (where unread_by_admin = true and status not in ('resolved', 'closed'))::integer,
    'urgent_open', count(*) filter (where priority = 'urgent' and status in ('open', 'in_progress'))::integer
  )
  into v_counts
  from public.support_tickets;

  select coalesce(
    jsonb_agg(row_to_json(q)::jsonb order by
      case when q.status = 'open' then 0 when q.status = 'in_progress' then 1 when q.status = 'answered' then 2 else 3 end asc,
      case when q.priority = 'urgent' then 0 when q.priority = 'high' then 1 else 2 end asc,
      q.last_message_at desc
    ),
    '[]'::jsonb
  )
  into v_tickets
  from (
    select
      t.id,
      t.ticket_code,
      t.created_by,
      coalesce(u.full_name, 'عضو إيجي غرام') as user_name,
      coalesce(u.handle, '') as user_handle,
      coalesce(u.avatar_url, '') as user_avatar,
      coalesce(u.verified, false) as user_verified,
      t.ad_account_id,
      coalesce(a.account_code, '') as ad_account_code,
      coalesce(a.business_name, '') as ad_business_name,
      coalesce(a.ad_balance_cents, 0) as ad_balance_cents,
      coalesce(a.escrow_reserved_cents, 0) as ad_escrow_cents,
      coalesce(a.currency, 'EGP') as ad_currency,
      coalesce(a.status, '') as ad_account_status,
      t.related_campaign_id,
      coalesce(c.title, '') as related_campaign_title,
      coalesce(c.status, '') as related_campaign_status,
      coalesce(c.budget_cents, 0) as related_campaign_budget_cents,
      coalesce(c.spent_cents, 0) as related_campaign_spent_cents,
      t.related_payment_intent_id,
      coalesce(pi.amount_cents, 0) as related_payment_amount_cents,
      coalesce(pi.currency, 'EGP') as related_payment_currency,
      coalesce(pi.provider, '') as related_payment_provider,
      coalesce(pi.status, '') as related_payment_status,
      t.source,
      t.category,
      t.priority,
      t.status,
      t.subject,
      t.messages_count,
      t.unread_by_user,
      t.unread_by_admin,
      t.assigned_admin_id,
      coalesce(adm.full_name, '') as assigned_admin_name,
      t.last_reply_by_role,
      t.last_message_preview,
      t.last_message_at,
      t.resolved_at,
      t.created_at,
      coalesce(
        (
          select jsonb_agg(
            jsonb_build_object(
              'id', m.id,
              'sender_user_id', m.sender_user_id,
              'sender_role', m.sender_role,
              'is_internal_note', m.is_internal_note,
              'sender_name', coalesce(sp.full_name, 'عضو'),
              'sender_handle', coalesce(sp.handle, ''),
              'body', m.body,
              'attachment_url', m.attachment_url,
              'created_at', m.created_at
            )
            order by m.created_at asc
          )
          from public.support_ticket_messages m
          left join public.profiles sp on sp.id = m.sender_user_id
          where m.ticket_id = t.id
        ),
        '[]'::jsonb
      ) as messages
    from public.support_tickets t
    left join public.profiles u on u.id = t.created_by
    left join public.profiles adm on adm.id = t.assigned_admin_id
    left join public.ad_accounts a on a.id = t.ad_account_id
    left join public.ad_campaigns c on c.id = t.related_campaign_id
    left join public.ad_payment_intents pi on pi.id = t.related_payment_intent_id
    where (v_status = 'all' or t.status = v_status or (v_status = 'awaiting' and t.status in ('open', 'in_progress')))
      and (v_category = 'all' or t.category = v_category)
      and (v_source = 'all' or t.source = v_source)
    limit 150
  ) q;

  return jsonb_build_object(
    'ok', true,
    'counts', v_counts,
    'tickets', v_tickets
  );
end;
$$;

revoke all on function public.admin_get_support_tickets_v1(text, text, text) from public, anon;
grant execute on function public.admin_get_support_tickets_v1(text, text, text) to authenticated;

-- 10. Admin Reply, Internal Note & Status/Priority Management RPC (Platform Admins Only)
create or replace function public.admin_reply_and_manage_support_ticket_v1(
  p_ticket_id uuid,
  p_body text default '',
  p_new_status text default null,
  p_new_priority text default null,
  p_is_internal_note boolean default false,
  p_attachment_url text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_clean_body text := btrim(coalesce(p_body, ''));
  v_clean_attach text := btrim(coalesce(p_attachment_url, ''));
  v_ticket public.support_tickets%rowtype;
  v_next_status text;
  v_next_priority text;
begin
  if v_uid is null or not public.is_platform_admin(v_uid) then
    raise exception 'Forbidden: Platform Admin privileges required';
  end if;

  select * into v_ticket
  from public.support_tickets
  where id = p_ticket_id
  for update;

  if not found then
    raise exception 'Ticket not found';
  end if;

  if v_clean_body <> '' and char_length(v_clean_body) > 4000 then
    raise exception 'نص الرد يتجاوز الحد المسموح (4000 حرف)';
  end if;

  if v_clean_attach <> '' and (char_length(v_clean_attach) > 600 or v_clean_attach !~* '^https://') then
    raise exception 'رابط المرفق غير صالح';
  end if;

  v_next_priority := case
    when lower(btrim(coalesce(p_new_priority, ''))) in ('normal', 'high', 'urgent')
      then lower(btrim(p_new_priority))
    else v_ticket.priority
  end;

  v_next_status := case
    when lower(btrim(coalesce(p_new_status, ''))) in ('open', 'in_progress', 'answered', 'resolved', 'closed')
      then lower(btrim(p_new_status))
    when v_clean_body <> '' and not coalesce(p_is_internal_note, false)
      then 'answered'
    else v_ticket.status
  end;

  if v_clean_body <> '' then
    insert into public.support_ticket_messages (
      ticket_id,
      sender_user_id,
      sender_role,
      is_internal_note,
      body,
      attachment_url
    )
    values (
      p_ticket_id,
      v_uid,
      'admin',
      coalesce(p_is_internal_note, false),
      v_clean_body,
      v_clean_attach
    );
  end if;

  update public.support_tickets
  set
    status = v_next_status,
    priority = v_next_priority,
    assigned_admin_id = coalesce(assigned_admin_id, v_uid),
    messages_count = case when v_clean_body <> '' and not coalesce(p_is_internal_note, false) then messages_count + 1 else messages_count end,
    unread_by_admin = false,
    unread_by_user = case when v_clean_body <> '' and not coalesce(p_is_internal_note, false) then true else unread_by_user end,
    last_reply_by_role = case when v_clean_body <> '' and not coalesce(p_is_internal_note, false) then 'admin' else last_reply_by_role end,
    last_message_preview = case when v_clean_body <> '' and not coalesce(p_is_internal_note, false) then left(v_clean_body, 180) else last_message_preview end,
    last_message_at = case when v_clean_body <> '' and not coalesce(p_is_internal_note, false) then timezone('utc', now()) else last_message_at end,
    resolved_at = case when v_next_status in ('resolved', 'closed') then coalesce(resolved_at, timezone('utc', now())) else null end,
    updated_at = timezone('utc', now())
  where id = p_ticket_id;

  -- Instant real-time in-app notification to the advertiser/user on non-internal Admin reply
  if v_clean_body <> '' and not coalesce(p_is_internal_note, false) then
    insert into public.notifications (
      recipient_id,
      actor_id,
      kind,
      entity_type,
      entity_id,
      title,
      body,
      is_read
    )
    values (
      v_ticket.created_by,
      v_uid,
      'system',
      'system',
      v_ticket.ticket_code,
      'رد من دعم إيجي غرام (' || v_ticket.ticket_code || ')',
      left(v_clean_body, 170),
      false
    );
  end if;

  insert into public.admin_audit_logs (
    actor_id,
    action,
    target_type,
    target_id,
    metadata
  )
  values (
    v_uid,
    case when v_clean_body <> '' then 'support_ticket_reply' else 'support_ticket_status_update' end,
    'support_ticket',
    v_ticket.ticket_code,
    jsonb_build_object(
      'ticket_id', p_ticket_id,
      'status', v_next_status,
      'priority', v_next_priority,
      'is_internal_note', coalesce(p_is_internal_note, false)
    )
  );

  return jsonb_build_object(
    'ok', true,
    'status', v_next_status,
    'priority', v_next_priority
  );
end;
$$;

revoke all on function public.admin_reply_and_manage_support_ticket_v1(uuid, text, text, text, boolean, text) from public, anon;
grant execute on function public.admin_reply_and_manage_support_ticket_v1(uuid, text, text, text, boolean, text) to authenticated;
