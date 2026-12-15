-- Egygram Phase 7: Super Admin / Moderation, Blue Badge Verification, Audit Log, Performance Indexes & Security Hardening

-- 1. Profile Admin Role, Suspension & Content Soft-Removal Columns
alter table public.profiles
  add column if not exists platform_role text not null default 'user';

alter table public.profiles
  add column if not exists is_suspended boolean not null default false;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'profiles_platform_role_check'
  ) then
    alter table public.profiles
      add constraint profiles_platform_role_check
      check (platform_role in ('user', 'moderator', 'super_admin'));
  end if;
end $$;

alter table public.posts
  add column if not exists is_removed boolean not null default false;

alter table public.comments
  add column if not exists is_removed boolean not null default false;

alter policy "Posts are viewable by everyone"
  on public.posts
  using (coalesce(is_removed, false) = false);

alter policy "Comments are viewable by everyone"
  on public.comments
  using (coalesce(is_removed, false) = false);

-- 2. Moderation, Verification & Immutable Audit Log Tables
create table if not exists public.content_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('post', 'reel', 'comment', 'profile', 'page', 'message', 'ad_campaign')),
  target_id text not null check (length(trim(target_id)) > 0),
  target_label text not null default '',
  reason text not null check (reason in ('spam', 'scam', 'harassment', 'bot_fraud', 'copyright', 'other')),
  details text not null default '',
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  reviewed_by uuid references public.profiles(id) on delete set null,
  resolution_note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.verification_requests (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('profile', 'page')),
  target_id uuid not null,
  target_name text not null check (length(trim(target_name)) > 0),
  target_handle text not null check (length(trim(target_handle)) > 0),
  category text not null default 'صانع محتوى',
  proof_note text not null default '',
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reviewed_by uuid references public.profiles(id) on delete set null,
  review_note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid not null references public.profiles(id) on delete cascade,
  action text not null,
  target_type text not null,
  target_id text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

do $$
begin
  if not exists (select 1 from pg_trigger where tgname = 'trg_content_reports_updated_at') then
    create trigger trg_content_reports_updated_at
      before update on public.content_reports
      for each row execute function public.set_updated_at();
  end if;

  if not exists (select 1 from pg_trigger where tgname = 'trg_verification_requests_updated_at') then
    create trigger trg_verification_requests_updated_at
      before update on public.verification_requests
      for each row execute function public.set_updated_at();
  end if;
end $$;

-- 3. Security Hardening: Fix IDOR Probing on RLS Helpers & Lock System/Financial Columns
create or replace function public.is_platform_admin(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select (p_user_id = (select auth.uid()))
    and exists (
      select 1
      from public.profiles pr
      where pr.id = p_user_id
        and pr.platform_role in ('moderator', 'super_admin')
        and coalesce(pr.is_suspended, false) = false
    );
$$;

create or replace function public.is_page_manager(p_page_id uuid, p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select (p_user_id = (select auth.uid()))
    and (
      exists (
        select 1 from public.pages
        where id = p_page_id and owner_id = p_user_id
      )
      or exists (
        select 1 from public.page_members
        where page_id = p_page_id
          and user_id = p_user_id
          and role in ('owner', 'admin')
      )
    );
$$;

create or replace function public.can_publish_as_page(p_page_id uuid, p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select (p_user_id = (select auth.uid()))
    and (
      exists (
        select 1 from public.pages
        where id = p_page_id and owner_id = p_user_id
      )
      or exists (
        select 1 from public.page_members
        where page_id = p_page_id
          and user_id = p_user_id
          and role in ('owner', 'admin', 'editor')
      )
    );
$$;

create or replace function public.is_thread_member(p_thread_id uuid, p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select (p_user_id = (select auth.uid()))
    and (
      exists (
        select 1 from public.threads
        where id = p_thread_id and owner_id = p_user_id
      )
      or exists (
        select 1 from public.thread_members
        where thread_id = p_thread_id and user_id = p_user_id
      )
    );
$$;

create or replace function public.can_post_in_thread(p_thread_id uuid, p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select (p_user_id = (select auth.uid()))
    and exists (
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

create or replace function public.protect_profile_system_fields()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.handle := lower(regexp_replace(trim(new.handle), '^@', ''));

  if new.handle is distinct from old.handle then
    if exists (select 1 from public.pages where lower(handle) = new.handle) then
      raise exception 'Handle % is already taken by a page', new.handle;
    end if;
  end if;

  if current_setting('request.jwt.claim.role', true) = 'authenticated'
     and coalesce(current_setting('app.admin_override', true), '') <> 'true' then
    new.verified := old.verified;
    new.followers_count := old.followers_count;
    new.following_count := old.following_count;
    new.posts_count := old.posts_count;
    new.platform_role := old.platform_role;
    new.is_suspended := old.is_suspended;
  end if;

  return new;
end;
$$;

create or replace function public.protect_page_system_fields()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.handle := lower(regexp_replace(trim(new.handle), '^@', ''));

  if new.handle is distinct from old.handle then
    if exists (select 1 from public.profiles where lower(handle) = new.handle) then
      raise exception 'Handle % is already taken by a profile', new.handle;
    end if;
  end if;

  if current_setting('request.jwt.claim.role', true) = 'authenticated'
     and coalesce(current_setting('app.admin_override', true), '') <> 'true' then
    new.owner_id := old.owner_id;
    new.verified := old.verified;
    new.followers_count := old.followers_count;
    new.posts_count := old.posts_count;
  end if;

  return new;
end;
$$;

create or replace function public.protect_ad_campaign_system_fields()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_setting('request.jwt.claim.role', true) = 'authenticated'
     and coalesce(current_setting('app.admin_override', true), '') <> 'true' then
    new.advertiser_user_id := old.advertiser_user_id;
    new.advertiser_type := old.advertiser_type;
    new.advertiser_id := old.advertiser_id;
    new.budget_cents := old.budget_cents;
    new.spent_cents := old.spent_cents;
    new.cpm_cents := old.cpm_cents;
    new.viewer_reward_cents := old.viewer_reward_cents;
    new.creator_share_pct := old.creator_share_pct;
    new.viewer_share_pct := old.viewer_share_pct;
    new.platform_share_pct := old.platform_share_pct;
    new.human_views_count := old.human_views_count;
    new.blocked_bots_count := old.blocked_bots_count;
    new.post_id := old.post_id;

    if old.status not in ('active', 'paused') or new.status not in ('active', 'paused') then
      new.status := old.status;
    end if;
  end if;

  return new;
end;
$$;

do $$
begin
  if not exists (select 1 from pg_trigger where tgname = 'trg_protect_ad_campaign_system_fields') then
    create trigger trg_protect_ad_campaign_system_fields
      before update on public.ad_campaigns
      for each row execute function public.protect_ad_campaign_system_fields();
  end if;
end $$;

create or replace function public.protect_thread_member_system_fields()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_setting('request.jwt.claim.role', true) = 'authenticated'
     and coalesce(current_setting('app.admin_override', true), '') <> 'true' then
    new.thread_id := old.thread_id;
    new.user_id := old.user_id;
    new.role := old.role;
  end if;
  return new;
end;
$$;

do $$
begin
  if not exists (select 1 from pg_trigger where tgname = 'trg_protect_thread_member_system_fields') then
    create trigger trg_protect_thread_member_system_fields
      before update on public.thread_members
      for each row execute function public.protect_thread_member_system_fields();
  end if;
end $$;

-- 4. Lock Down Treasury & Configure RLS Policies for Admin + New Tables
alter policy "Treasury metrics readable by authenticated users"
  on public.platform_treasury
  using (public.is_platform_admin((select auth.uid())));

alter table public.content_reports enable row level security;
alter table public.verification_requests enable row level security;
alter table public.admin_audit_logs enable row level security;

create policy "Users can submit content reports"
  on public.content_reports for insert to authenticated
  with check (reporter_id = (select auth.uid()));

create policy "Users or admins can view content reports"
  on public.content_reports for select to authenticated
  using (reporter_id = (select auth.uid()) or public.is_platform_admin((select auth.uid())));

create policy "Users can submit verification requests"
  on public.verification_requests for insert to authenticated
  with check (
    requester_id = (select auth.uid())
    and (
      (target_type = 'profile' and target_id = (select auth.uid()))
      or (target_type = 'page' and public.is_page_manager(target_id, (select auth.uid())))
    )
  );

create policy "Users or admins can view verification requests"
  on public.verification_requests for select to authenticated
  using (requester_id = (select auth.uid()) or public.is_platform_admin((select auth.uid())));

create policy "Admins can view audit logs"
  on public.admin_audit_logs for select to authenticated
  using (public.is_platform_admin((select auth.uid())));

create policy "Admins can view all ad campaigns"
  on public.ad_campaigns for select to authenticated
  using (public.is_platform_admin((select auth.uid())));

create policy "Admins can view all payout requests"
  on public.payout_requests for select to authenticated
  using (public.is_platform_admin((select auth.uid())));

create policy "Admins can view all payment orders"
  on public.payment_orders for select to authenticated
  using (public.is_platform_admin((select auth.uid())));

create policy "Admins can view all verified ad views"
  on public.ad_verified_views for select to authenticated
  using (public.is_platform_admin((select auth.uid())));

-- 5. Super Admin Atomic RPCs (all SECURITY DEFINER + search_path = public + audit trail)
create or replace function public.bootstrap_first_super_admin()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_existing_admin uuid;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select id into v_existing_admin
  from public.profiles
  where platform_role = 'super_admin'
  limit 1;

  if v_existing_admin is not null then
    if v_existing_admin = v_uid then
      return jsonb_build_object('ok', true, 'role', 'super_admin', 'already', true);
    end if;
    raise exception 'Super admin already initialized on this platform';
  end if;

  perform set_config('app.admin_override', 'true', true);

  update public.profiles
  set platform_role = 'super_admin',
      verified = true
  where id = v_uid;

  insert into public.admin_audit_logs (actor_id, action, target_type, target_id, metadata)
  values (v_uid, 'bootstrap_super_admin', 'profile', v_uid::text, jsonb_build_object('role', 'super_admin'));

  return jsonb_build_object('ok', true, 'role', 'super_admin', 'already', false);
end;
$$;

create or replace function public.admin_get_dashboard_snapshot()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_treasury jsonb;
  v_campaigns jsonb;
  v_payouts jsonb;
  v_reports jsonb;
  v_verifications jsonb;
  v_audit_logs jsonb;
  v_recent_users jsonb;
begin
  if not public.is_platform_admin(v_uid) then
    raise exception 'Admin access required';
  end if;

  select to_jsonb(t) into v_treasury
  from public.platform_treasury t
  where t.id = 'egygram_main';

  select coalesce(jsonb_agg(row_to_json(c) order by c.created_at desc), '[]'::jsonb)
  into v_campaigns
  from (
    select id, advertiser_user_id, advertiser_name, advertiser_handle, title, ad_text, brand_domain,
           objective, placement, budget_cents, spent_cents, viewer_reward_cents,
           creator_share_pct, viewer_share_pct, platform_share_pct,
           human_views_count, blocked_bots_count, status, created_at
    from public.ad_campaigns
    order by created_at desc
    limit 40
  ) c;

  select coalesce(jsonb_agg(row_to_json(p) order by p.created_at desc), '[]'::jsonb)
  into v_payouts
  from (
    select pr.id, pr.user_id, pf.full_name as user_name, pf.handle as user_handle,
           pr.source_bucket, pr.amount_cents, pr.payout_rail, pr.payout_destination,
           pr.kyc_full_name, pr.kyc_document_last4, pr.kyc_status, pr.status, pr.created_at
    from public.payout_requests pr
    left join public.profiles pf on pf.id = pr.user_id
    order by pr.created_at desc
    limit 40
  ) p;

  select coalesce(jsonb_agg(row_to_json(r) order by r.created_at desc), '[]'::jsonb)
  into v_reports
  from (
    select cr.id, cr.reporter_id, pf.handle as reporter_handle, cr.target_type, cr.target_id,
           cr.target_label, cr.reason, cr.details, cr.status, cr.resolution_note, cr.created_at
    from public.content_reports cr
    left join public.profiles pf on pf.id = cr.reporter_id
    order by cr.created_at desc
    limit 40
  ) r;

  select coalesce(jsonb_agg(row_to_json(v) order by v.created_at desc), '[]'::jsonb)
  into v_verifications
  from (
    select vr.id, vr.requester_id, vr.target_type, vr.target_id, vr.target_name, vr.target_handle,
           vr.category, vr.proof_note, vr.status, vr.review_note, vr.created_at
    from public.verification_requests vr
    order by vr.created_at desc
    limit 40
  ) v;

  select coalesce(jsonb_agg(row_to_json(a) order by a.created_at desc), '[]'::jsonb)
  into v_audit_logs
  from (
    select al.id, al.actor_id, pf.handle as actor_handle, al.action, al.target_type, al.target_id,
           al.metadata, al.created_at
    from public.admin_audit_logs al
    left join public.profiles pf on pf.id = al.actor_id
    order by al.created_at desc
    limit 30
  ) a;

  select coalesce(jsonb_agg(row_to_json(u) order by u.created_at desc), '[]'::jsonb)
  into v_recent_users
  from (
    select id, full_name, handle, avatar_url, verified, platform_role, is_suspended,
           followers_count, posts_count, created_at
    from public.profiles
    order by created_at desc
    limit 25
  ) u;

  return jsonb_build_object(
    'treasury', coalesce(v_treasury, jsonb_build_object('platform_revenue_cents', 0, 'total_verified_views', 0, 'total_blocked_bots', 0)),
    'counts', jsonb_build_object(
      'users', (select count(*) from public.profiles),
      'pages', (select count(*) from public.pages),
      'posts', (select count(*) from public.posts where coalesce(is_removed, false) = false),
      'open_reports', (select count(*) from public.content_reports where status = 'open'),
      'pending_payouts', (select count(*) from public.payout_requests where status = 'pending'),
      'pending_verifications', (select count(*) from public.verification_requests where status = 'pending'),
      'active_campaigns', (select count(*) from public.ad_campaigns where status = 'active'),
      'paid_orders_cents', coalesce((select sum(amount_cents) from public.payment_orders where status = 'paid' and currency = 'USD'), 0)
    ),
    'campaigns', v_campaigns,
    'payouts', v_payouts,
    'reports', v_reports,
    'verifications', v_verifications,
    'audit_logs', v_audit_logs,
    'recent_users', v_recent_users
  );
end;
$$;

create or replace function public.admin_review_campaign(
  p_campaign_id uuid,
  p_decision text,
  p_note text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_status text;
begin
  if not public.is_platform_admin(v_uid) then
    raise exception 'Admin access required';
  end if;

  if p_decision = 'approve' then
    v_status := 'active';
  elsif p_decision = 'pause' then
    v_status := 'paused';
  elsif p_decision = 'reject' then
    v_status := 'rejected';
  else
    raise exception 'Invalid campaign decision';
  end if;

  perform set_config('app.admin_override', 'true', true);

  update public.ad_campaigns
  set status = v_status
  where id = p_campaign_id;

  if not found then
    raise exception 'Campaign not found';
  end if;

  insert into public.admin_audit_logs (actor_id, action, target_type, target_id, metadata)
  values (v_uid, 'review_campaign_' || p_decision, 'ad_campaign', p_campaign_id::text, jsonb_build_object('status', v_status, 'note', coalesce(p_note, '')));

  return jsonb_build_object('ok', true, 'campaign_id', p_campaign_id, 'status', v_status);
end;
$$;

create or replace function public.admin_review_payout(
  p_payout_id uuid,
  p_decision text,
  p_note text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.payout_requests%rowtype;
begin
  if not public.is_platform_admin(v_uid) then
    raise exception 'Admin access required';
  end if;

  select * into v_row
  from public.payout_requests
  where id = p_payout_id
  for update;

  if not found then
    raise exception 'Payout request not found';
  end if;

  if p_decision = 'verify_kyc' then
    update public.payout_requests
    set kyc_status = 'verified',
        status = case when status = 'pending' then 'approved' else status end
    where id = p_payout_id;
  elsif p_decision = 'mark_paid' then
    if v_row.status = 'rejected' then
      raise exception 'Cannot pay a rejected payout request';
    end if;
    update public.payout_requests
    set kyc_status = 'verified',
        status = 'paid'
    where id = p_payout_id;
  elsif p_decision = 'reject' then
    if v_row.status in ('paid', 'rejected') then
      raise exception 'Payout request already finalized';
    end if;

    update public.payout_requests
    set kyc_status = 'rejected',
        status = 'rejected'
    where id = p_payout_id;

    insert into public.wallet_accounts (user_id) values (v_row.user_id) on conflict do nothing;

    if v_row.source_bucket = 'viewer_usd' then
      update public.wallet_accounts
      set viewer_usd_cents = viewer_usd_cents + v_row.amount_cents
      where user_id = v_row.user_id;
    else
      update public.wallet_accounts
      set creator_usd_cents = creator_usd_cents + v_row.amount_cents
      where user_id = v_row.user_id;
    end if;

    insert into public.ledger_entries (
      account_user_id, bucket, delta_amount, reference_type, reference_id, idempotency_key, description
    )
    values (
      v_row.user_id,
      v_row.source_bucket,
      v_row.amount_cents,
      'payout_refund',
      v_row.id::text,
      'payout_refund:' || v_row.id::text,
      'استرداد طلب سحب مرفوض (' || coalesce(nullif(trim(p_note), ''), 'مراجعة KYC') || ')'
    )
    on conflict (idempotency_key) do nothing;
  else
    raise exception 'Invalid payout decision';
  end if;

  insert into public.admin_audit_logs (actor_id, action, target_type, target_id, metadata)
  values (v_uid, 'review_payout_' || p_decision, 'payout_request', p_payout_id::text, jsonb_build_object('note', coalesce(p_note, '')));

  return jsonb_build_object('ok', true, 'payout_id', p_payout_id, 'decision', p_decision);
end;
$$;

create or replace function public.admin_review_report(
  p_report_id uuid,
  p_decision text,
  p_remove_target boolean default false,
  p_note text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_rep public.content_reports%rowtype;
  v_next_status text;
  v_target_uuid uuid;
begin
  if not public.is_platform_admin(v_uid) then
    raise exception 'Admin access required';
  end if;

  if p_decision = 'resolve' then
    v_next_status := 'resolved';
  elsif p_decision = 'dismiss' then
    v_next_status := 'dismissed';
  else
    raise exception 'Invalid report decision';
  end if;

  select * into v_rep
  from public.content_reports
  where id = p_report_id
  for update;

  if not found then
    raise exception 'Report not found';
  end if;

  if p_remove_target and v_next_status = 'resolved' then
    if v_rep.target_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      v_target_uuid := v_rep.target_id::uuid;
      if v_rep.target_type = 'post' then
        update public.posts set is_removed = true where id = v_target_uuid;
      elsif v_rep.target_type = 'comment' then
        update public.comments set is_removed = true where id = v_target_uuid;
      elsif v_rep.target_type = 'ad_campaign' then
        perform set_config('app.admin_override', 'true', true);
        update public.ad_campaigns set status = 'rejected' where id = v_target_uuid;
      elsif v_rep.target_type = 'profile' then
        perform set_config('app.admin_override', 'true', true);
        update public.profiles set is_suspended = true where id = v_target_uuid and platform_role = 'user';
      end if;
    end if;
  end if;

  update public.content_reports
  set status = v_next_status,
      reviewed_by = v_uid,
      resolution_note = coalesce(p_note, '')
  where id = p_report_id;

  insert into public.admin_audit_logs (actor_id, action, target_type, target_id, metadata)
  values (
    v_uid,
    'review_report_' || v_next_status,
    v_rep.target_type,
    v_rep.target_id,
    jsonb_build_object('report_id', p_report_id, 'remove_target', p_remove_target, 'note', coalesce(p_note, ''))
  );

  return jsonb_build_object('ok', true, 'report_id', p_report_id, 'status', v_next_status);
end;
$$;

create or replace function public.admin_review_verification(
  p_request_id uuid,
  p_decision text,
  p_note text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_req public.verification_requests%rowtype;
  v_status text;
begin
  if not public.is_platform_admin(v_uid) then
    raise exception 'Admin access required';
  end if;

  if p_decision = 'approve' then
    v_status := 'approved';
  elsif p_decision = 'reject' then
    v_status := 'rejected';
  else
    raise exception 'Invalid verification decision';
  end if;

  select * into v_req
  from public.verification_requests
  where id = p_request_id
  for update;

  if not found then
    raise exception 'Verification request not found';
  end if;

  perform set_config('app.admin_override', 'true', true);

  if v_status = 'approved' then
    if v_req.target_type = 'profile' then
      update public.profiles set verified = true where id = v_req.target_id;
    else
      update public.pages set verified = true where id = v_req.target_id;
    end if;
  end if;

  update public.verification_requests
  set status = v_status,
      reviewed_by = v_uid,
      review_note = coalesce(p_note, '')
  where id = p_request_id;

  insert into public.admin_audit_logs (actor_id, action, target_type, target_id, metadata)
  values (v_uid, 'review_verification_' || v_status, v_req.target_type, v_req.target_id::text, jsonb_build_object('request_id', p_request_id, 'note', coalesce(p_note, '')));

  return jsonb_build_object('ok', true, 'request_id', p_request_id, 'status', v_status);
end;
$$;

create or replace function public.admin_toggle_verified(
  p_target_type text,
  p_target_id uuid,
  p_verified boolean
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if not public.is_platform_admin(v_uid) then
    raise exception 'Admin access required';
  end if;

  if p_target_type not in ('profile', 'page') then
    raise exception 'Invalid target_type';
  end if;

  perform set_config('app.admin_override', 'true', true);

  if p_target_type = 'profile' then
    update public.profiles set verified = p_verified where id = p_target_id;
  else
    update public.pages set verified = p_verified where id = p_target_id;
  end if;

  insert into public.admin_audit_logs (actor_id, action, target_type, target_id, metadata)
  values (v_uid, 'toggle_verified', p_target_type, p_target_id::text, jsonb_build_object('verified', p_verified));

  return jsonb_build_object('ok', true, 'target_id', p_target_id, 'verified', p_verified);
end;
$$;

-- 6. Covering Indexes for All Unindexed Foreign Keys & New Admin Tables
create index if not exists idx_ad_campaigns_post_id on public.ad_campaigns (post_id);
create index if not exists idx_comments_author_id on public.comments (author_id);
create index if not exists idx_message_reactions_user_id on public.message_reactions (user_id);
create index if not exists idx_message_views_viewer_id on public.message_views (viewer_id);
create index if not exists idx_messages_sender_id on public.messages (sender_id);
create index if not exists idx_owned_gifts_gift_id on public.owned_gifts (gift_id);
create index if not exists idx_owned_gifts_post_id on public.owned_gifts (post_id);
create index if not exists idx_owned_gifts_sender_user_id on public.owned_gifts (sender_user_id);
create index if not exists idx_post_likes_user_id on public.post_likes (user_id);
create index if not exists idx_post_saves_user_id on public.post_saves (user_id);
create index if not exists idx_posts_author_user_id on public.posts (author_user_id);
create index if not exists idx_reel_comments_author_id on public.reel_comments (author_id);
create index if not exists idx_reel_likes_user_id on public.reel_likes (user_id);
create index if not exists idx_reels_author_user_id on public.reels (author_user_id);
create index if not exists idx_stories_author_user_id on public.stories (author_user_id);
create index if not exists idx_story_views_viewer_id on public.story_views (viewer_id);
create index if not exists idx_threads_owner_id on public.threads (owner_id);

create index if not exists idx_content_reports_status_created on public.content_reports (status, created_at desc);
create index if not exists idx_content_reports_reporter on public.content_reports (reporter_id);
create index if not exists idx_verification_requests_status_created on public.verification_requests (status, created_at desc);
create index if not exists idx_verification_requests_requester on public.verification_requests (requester_id);
create index if not exists idx_admin_audit_logs_created on public.admin_audit_logs (created_at desc);

-- 7. Strict Function Execute Permissions
revoke all on function public.bootstrap_first_super_admin() from public;
grant execute on function public.bootstrap_first_super_admin() to authenticated;

revoke all on function public.admin_get_dashboard_snapshot() from public;
grant execute on function public.admin_get_dashboard_snapshot() to authenticated;

revoke all on function public.admin_review_campaign(uuid, text, text) from public;
grant execute on function public.admin_review_campaign(uuid, text, text) to authenticated;

revoke all on function public.admin_review_payout(uuid, text, text) from public;
grant execute on function public.admin_review_payout(uuid, text, text) to authenticated;

revoke all on function public.admin_review_report(uuid, text, boolean, text) from public;
grant execute on function public.admin_review_report(uuid, text, boolean, text) to authenticated;

revoke all on function public.admin_review_verification(uuid, text, text) from public;
grant execute on function public.admin_review_verification(uuid, text, text) to authenticated;

revoke all on function public.admin_toggle_verified(text, uuid, boolean) from public;
grant execute on function public.admin_toggle_verified(text, uuid, boolean) to authenticated;
