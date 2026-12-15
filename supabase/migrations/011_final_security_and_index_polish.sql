-- Egygram Final Security & Index Polish
-- 1. Cover the 3 new admin foreign keys so unindexed_foreign_keys reaches 0
create index if not exists idx_admin_audit_logs_actor_id on public.admin_audit_logs (actor_id);
create index if not exists idx_content_reports_reviewed_by on public.content_reports (reviewed_by);
create index if not exists idx_verification_requests_reviewed_by on public.verification_requests (reviewed_by);

-- 2. Explicitly revoke anon execute on all admin/internal SECURITY DEFINER functions
revoke execute on function public.bootstrap_first_super_admin() from anon, public;
grant execute on function public.bootstrap_first_super_admin() to authenticated;

revoke execute on function public.admin_get_dashboard_snapshot() from anon, public;
grant execute on function public.admin_get_dashboard_snapshot() to authenticated;

revoke execute on function public.admin_review_campaign(uuid, text, text) from anon, public;
grant execute on function public.admin_review_campaign(uuid, text, text) to authenticated;

revoke execute on function public.admin_review_payout(uuid, text, text) from anon, public;
grant execute on function public.admin_review_payout(uuid, text, text) to authenticated;

revoke execute on function public.admin_review_report(uuid, text, boolean, text) from anon, public;
grant execute on function public.admin_review_report(uuid, text, boolean, text) to authenticated;

revoke execute on function public.admin_review_verification(uuid, text, text) from anon, public;
grant execute on function public.admin_review_verification(uuid, text, text) to authenticated;

revoke execute on function public.admin_toggle_verified(text, uuid, boolean) from anon, public;
grant execute on function public.admin_toggle_verified(text, uuid, boolean) to authenticated;

revoke execute on function public.is_platform_admin(uuid) from anon, public;
grant execute on function public.is_platform_admin(uuid) to authenticated;

-- Also lock down all financial & social write SECURITY DEFINER RPCs from anon role explicitly
revoke execute on function public.record_verified_ad_view(uuid, integer, jsonb, uuid) from anon, public;
grant execute on function public.record_verified_ad_view(uuid, integer, jsonb, uuid) to authenticated;

revoke execute on function public.convert_viewer_usd_to_stars(bigint) from anon, public;
grant execute on function public.convert_viewer_usd_to_stars(bigint) to authenticated;

revoke execute on function public.send_collectible_gift(text, uuid, uuid) from anon, public;
grant execute on function public.send_collectible_gift(text, uuid, uuid) to authenticated;

revoke execute on function public.create_ad_campaign(text, uuid, text, text, text, text, text, text, text, text, text, text, text, text, bigint, bigint) from anon, public;
grant execute on function public.create_ad_campaign(text, uuid, text, text, text, text, text, text, text, text, text, text, text, text, bigint, bigint) to authenticated;

revoke execute on function public.submit_payout_request(text, bigint, text, text, text, text) from anon, public;
grant execute on function public.submit_payout_request(text, bigint, text, text, text, text) to authenticated;

revoke execute on function public.unlock_star_message(uuid) from anon, public;
grant execute on function public.unlock_star_message(uuid) to authenticated;

revoke execute on function public.start_direct_thread(text) from anon, public;
grant execute on function public.start_direct_thread(text) to authenticated;
