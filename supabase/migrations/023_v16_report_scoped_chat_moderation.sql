-- ============================================================================
-- Egygram v16: Transparent, Report-Gated Conversation Moderation (Trust & Safety)
-- 1. Allows chat participants to report threats/extortion/scams/harassment on a thread.
-- 2. Grants Platform Admins a strictly report-gated RPC to inspect the full
--    conversation ONLY for threads with a verified participant report.
-- 3. Immutably logs every inspection into public.admin_audit_logs.
-- ============================================================================

-- 1. Expand content_reports constraints to support 'thread' target_type & 'threat' reason
do $$
begin
  alter table public.content_reports drop constraint if exists content_reports_target_type_check;
  alter table public.content_reports
    add constraint content_reports_target_type_check
    check (target_type in ('post', 'reel', 'comment', 'profile', 'page', 'message', 'thread', 'ad_campaign'));

  alter table public.content_reports drop constraint if exists content_reports_reason_check;
  alter table public.content_reports
    add constraint content_reports_reason_check
    check (reason in ('threat', 'spam', 'scam', 'harassment', 'bot_fraud', 'copyright', 'other'));
end $$;

-- 2. Participant-Verified Thread Safety Report RPC
create or replace function public.report_thread_safety(
  p_thread_id uuid,
  p_reason text default 'threat',
  p_details text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_thread public.threads%rowtype;
  v_reason text;
  v_report_id uuid;
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  select * into v_thread
  from public.threads
  where id = p_thread_id;

  if v_thread.id is null then
    raise exception 'THREAD_NOT_FOUND';
  end if;

  -- Strictly require reporter to be a real participant or owner of this conversation
  if v_thread.owner_id <> v_uid and not exists (
    select 1 from public.thread_members tm
    where tm.thread_id = p_thread_id and tm.user_id = v_uid
  ) then
    raise exception 'NOT_THREAD_PARTICIPANT';
  end if;

  v_reason := case
    when p_reason in ('threat', 'spam', 'scam', 'harassment', 'copyright', 'other') then p_reason
    else 'threat'
  end;

  insert into public.content_reports (
    reporter_id,
    target_type,
    target_id,
    target_label,
    reason,
    details,
    status
  )
  values (
    v_uid,
    'thread',
    p_thread_id::text,
    'محادثة: ' || left(v_thread.title, 80),
    v_reason,
    left(coalesce(nullif(trim(p_details), ''), 'بلاغ أمان على محادثة (مراجعة سياق المحادثة الكامل)'), 500),
    'open'
  )
  returning id into v_report_id;

  return jsonb_build_object(
    'report_id', v_report_id,
    'thread_id', p_thread_id,
    'status', 'open'
  );
end;
$$;

revoke all on function public.report_thread_safety(uuid, text, text) from public, anon;
grant execute on function public.report_thread_safety(uuid, text, text) to authenticated;

-- 3. Strictly Report-Gated Admin Conversation Evidence Viewer + Immutable Audit Log
create or replace function public.admin_get_reported_thread_messages(
  p_report_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_report public.content_reports%rowtype;
  v_thread_id uuid;
  v_thread public.threads%rowtype;
  v_participants jsonb;
  v_messages jsonb;
begin
  if not public.is_platform_admin(v_uid) then
    raise exception 'Admin access required';
  end if;

  select * into v_report
  from public.content_reports
  where id = p_report_id;

  if v_report.id is null then
    raise exception 'REPORT_NOT_FOUND';
  end if;

  if v_report.target_type = 'thread' then
    begin
      v_thread_id := v_report.target_id::uuid;
    exception when others then
      raise exception 'INVALID_THREAD_ID';
    end;
  elsif v_report.target_type = 'message' then
    begin
      select m.thread_id into v_thread_id
      from public.messages m
      where m.id = v_report.target_id::uuid;
    exception when others then
      raise exception 'INVALID_MESSAGE_ID';
    end;
  else
    raise exception 'REPORT_NOT_CONVERSATION';
  end if;

  if v_thread_id is null then
    raise exception 'THREAD_NOT_FOUND';
  end if;

  select * into v_thread
  from public.threads
  where id = v_thread_id;

  if v_thread.id is null then
    raise exception 'THREAD_NOT_FOUND';
  end if;

  -- Enforce that the reporter is genuinely a participant/owner of this conversation
  if v_thread.owner_id <> v_report.reporter_id and not exists (
    select 1 from public.thread_members tm
    where tm.thread_id = v_thread_id and tm.user_id = v_report.reporter_id
  ) then
    raise exception 'REPORTER_NOT_PARTICIPANT';
  end if;

  -- Mandatory immutable audit log entry for every Trust & Safety inspection
  insert into public.admin_audit_logs (
    actor_id,
    action,
    target_type,
    target_id,
    metadata
  )
  values (
    v_uid,
    'inspect_reported_thread',
    'thread',
    v_thread_id::text,
    jsonb_build_object(
      'report_id', p_report_id,
      'reporter_id', v_report.reporter_id,
      'reason', v_report.reason
    )
  );

  select coalesce(jsonb_agg(row_to_json(p)), '[]'::jsonb)
  into v_participants
  from (
    select pr.id, pr.full_name, pr.handle, pr.verified, pr.is_suspended, tm.role
    from public.thread_members tm
    join public.profiles pr on pr.id = tm.user_id
    where tm.thread_id = v_thread_id
    order by tm.joined_at asc
    limit 50
  ) p;

  select coalesce(jsonb_agg(row_to_json(msg) order by msg.created_at asc), '[]'::jsonb)
  into v_messages
  from (
    select
      m.id,
      m.sender_id,
      coalesce(pr.full_name, 'مستخدم') as sender_name,
      coalesce(pr.handle, 'user') as sender_handle,
      m.body,
      m.media_url,
      m.topic_slug,
      m.created_at
    from public.messages m
    left join public.profiles pr on pr.id = m.sender_id
    where m.thread_id = v_thread_id
    order by m.created_at asc
    limit 500
  ) msg;

  return jsonb_build_object(
    'report_id', p_report_id,
    'reason', v_report.reason,
    'details', v_report.details,
    'thread', jsonb_build_object(
      'id', v_thread.id,
      'kind', v_thread.kind,
      'title', v_thread.title,
      'created_at', v_thread.created_at
    ),
    'participants', v_participants,
    'messages', v_messages
  );
end;
$$;

revoke all on function public.admin_get_reported_thread_messages(uuid) from public, anon;
grant execute on function public.admin_get_reported_thread_messages(uuid) to authenticated;
