-- Harden SECURITY DEFINER trigger & internal functions against unnecessary REST RPC exposure

revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.handle_new_page() from public, anon, authenticated;
revoke all on function public.sync_follow_counts() from public, anon, authenticated;

revoke all on function public.find_profile_by_handle(text) from public, anon;
grant execute on function public.find_profile_by_handle(text) to authenticated;

revoke all on function public.is_page_manager(uuid, uuid) from public, anon;
grant execute on function public.is_page_manager(uuid, uuid) to authenticated;
