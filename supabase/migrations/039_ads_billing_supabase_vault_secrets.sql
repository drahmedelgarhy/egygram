-- ============================================================================
-- 039_ads_billing_supabase_vault_secrets.sql
-- Stores merchant Kashier & PayPal gateway credentials encrypted at rest inside
-- Supabase Vault (vault.secrets / pgsodium AEAD), accessible strictly and
-- exclusively to service_role (Edge Functions). Zero access for anon/authenticated.
-- ============================================================================

create or replace function public.upsert_ads_billing_vault_secrets_service(
  p_secrets jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, vault
as $$
declare
  v_allowed text[] := array[
    'EGYGRAM_ADS_KASHIER_MERCHANT_ID',
    'EGYGRAM_ADS_KASHIER_API_KEY',
    'EGYGRAM_ADS_KASHIER_SECRET_KEY',
    'EGYGRAM_ADS_KASHIER_MODE',
    'EGYGRAM_ADS_PAYPAL_CLIENT_ID',
    'EGYGRAM_ADS_PAYPAL_CLIENT_SECRET',
    'EGYGRAM_ADS_PAYPAL_ENV',
    'EGYGRAM_ADS_PAYPAL_WEBHOOK_ID'
  ];
  v_key text;
  v_val text;
  v_existing_id uuid;
  v_count int := 0;
begin
  if p_secrets is null or jsonb_typeof(p_secrets) <> 'object' then
    raise exception 'INVALID_SECRETS_PAYLOAD';
  end if;

  foreach v_key in array v_allowed loop
    if p_secrets ? v_key then
      v_val := trim(coalesce(p_secrets ->> v_key, ''));
      if length(v_val) > 0 then
        select id into v_existing_id
        from vault.secrets
        where name = v_key
        limit 1;

        if v_existing_id is not null then
          perform vault.update_secret(
            v_existing_id,
            v_val,
            v_key,
            'Egygram Ads Manager Encrypted Gateway Credential'
          );
        else
          perform vault.create_secret(
            v_val,
            v_key,
            'Egygram Ads Manager Encrypted Gateway Credential'
          );
        end if;
        v_count := v_count + 1;
      end if;
    end if;
  end loop;

  return jsonb_build_object(
    'ok', true,
    'stored_count', v_count
  );
end;
$$;

revoke all on function public.upsert_ads_billing_vault_secrets_service(jsonb) from public, anon, authenticated;
grant execute on function public.upsert_ads_billing_vault_secrets_service(jsonb) to service_role;

create or replace function public.get_ads_billing_gateway_secrets_service()
returns jsonb
language plpgsql
security definer
set search_path = public, vault
as $$
declare
  v_out jsonb := '{}'::jsonb;
  v_rec record;
begin
  for v_rec in
    select name, decrypted_secret
    from vault.decrypted_secrets
    where name in (
      'EGYGRAM_ADS_KASHIER_MERCHANT_ID',
      'EGYGRAM_ADS_KASHIER_API_KEY',
      'EGYGRAM_ADS_KASHIER_SECRET_KEY',
      'EGYGRAM_ADS_KASHIER_MODE',
      'EGYGRAM_ADS_PAYPAL_CLIENT_ID',
      'EGYGRAM_ADS_PAYPAL_CLIENT_SECRET',
      'EGYGRAM_ADS_PAYPAL_ENV',
      'EGYGRAM_ADS_PAYPAL_WEBHOOK_ID'
    )
  loop
    if v_rec.decrypted_secret is not null and length(trim(v_rec.decrypted_secret)) > 0 then
      v_out := v_out || jsonb_build_object(v_rec.name, trim(v_rec.decrypted_secret));
    end if;
  end loop;

  return v_out;
end;
$$;

revoke all on function public.get_ads_billing_gateway_secrets_service() from public, anon, authenticated;
grant execute on function public.get_ads_billing_gateway_secrets_service() to service_role;
