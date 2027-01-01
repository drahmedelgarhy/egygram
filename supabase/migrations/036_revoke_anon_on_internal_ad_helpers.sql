-- ============================================================================
-- 036_revoke_anon_on_internal_ad_helpers.sql
-- Least-privilege hardening: revokes anonymous RPC execution on internal Ad
-- Account RBAC, policy-scanner, and FX helper functions while retaining
-- authenticated & service_role execution for RLS policies and Edge Functions.
-- ============================================================================

revoke all on function public.get_ad_account_role(uuid, uuid) from public, anon;
grant execute on function public.get_ad_account_role(uuid, uuid) to authenticated, service_role;

revoke all on function public.can_read_ad_account(uuid, uuid) from public, anon;
grant execute on function public.can_read_ad_account(uuid, uuid) to authenticated, service_role;

revoke all on function public.can_write_ad_campaigns(uuid, uuid) from public, anon;
grant execute on function public.can_write_ad_campaigns(uuid, uuid) to authenticated, service_role;

revoke all on function public.can_manage_ad_account(uuid, uuid) from public, anon;
grant execute on function public.can_manage_ad_account(uuid, uuid) to authenticated, service_role;

revoke all on function public.evaluate_ad_policy_violations(text, text, text) from public, anon;
grant execute on function public.evaluate_ad_policy_violations(text, text, text) to authenticated, service_role;

revoke all on function public.get_ad_currency_fx_rate(text) from public, anon;
grant execute on function public.get_ad_currency_fx_rate(text) to authenticated, service_role;
