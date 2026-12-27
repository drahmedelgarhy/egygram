-- Egygram v9 Migration: Mobile App Store (Apple IAP) & Google Play Billing Providers
-- Expands payment_orders.provider check constraint so server-verified mobile Store IAP
-- webhooks (App Store / Google Play / RevenueCat) reuse the atomic credit_paid_order() RPC.

alter table public.payment_orders
  drop constraint if exists payment_orders_provider_check;

alter table public.payment_orders
  add constraint payment_orders_provider_check
  check (provider in ('paypal', 'kashier', 'apple_iap', 'google_play'));

comment on column public.payment_orders.provider is
  'Payment provider: apple_iap, google_play (primary mobile IAP), or legacy paypal/kashier.';
