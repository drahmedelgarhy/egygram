-- =============================================================================
-- Egygram v19 Migration: Add Royal Emerald + 4 Egygram Signature Collectibles
-- Total Live Catalog = 71 Luxury Animated 3D Gifts (1★ to 50,000★)
-- =============================================================================

INSERT INTO public.gift_catalog (id, name, stars_cost, tier, total_edition, remaining_stock, accent_color)
VALUES
  ('gift-egygram-lantern', 'فانوس إيجي غرام',    120,  'limited', 1000, 1000, '#F59E0B'),
  ('gift-golden-scarab',   'جعران الذهب',         250,  'limited', 750,  750,  '#10B981'),
  ('gift-royal-emerald',   'زمردة ملكية',         300,  'limited', 600,  600,  '#10B981'),
  ('gift-diamond-sphinx',  'أبو الهول الألماسي',  4200, 'premium', 60,   60,   '#38BDF8'),
  ('gift-pharaoh-chariot', 'عربة فرعونية نارية',  6800, 'premium', 40,   40,   '#F59E0B')
ON CONFLICT (id) DO UPDATE
SET
  name = EXCLUDED.name,
  stars_cost = EXCLUDED.stars_cost,
  tier = EXCLUDED.tier,
  total_edition = COALESCE(public.gift_catalog.total_edition, EXCLUDED.total_edition),
  remaining_stock = COALESCE(public.gift_catalog.remaining_stock, EXCLUDED.remaining_stock),
  accent_color = EXCLUDED.accent_color;
