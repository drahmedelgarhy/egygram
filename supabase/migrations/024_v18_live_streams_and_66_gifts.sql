-- =============================================================================
-- Egygram v18 Migration: 66 Luxury 3D Gifts Catalog + Egygram LIVE Rooms & VFX
-- Strictly preserves all 33+ RLS tables & SECURITY DEFINER security invariants
-- =============================================================================

-- 1) Upsert complete 66-Gift Economy (16 Hero Flagships + 50 New Gifts: 1★ to 50,000★)
INSERT INTO public.gift_catalog (id, name, stars_cost, tier, total_edition, remaining_stock, accent_color)
VALUES
  -- Daily & Classic (1★ – 45★)
  ('gift-red-heart',          'قلب أحمر',        1,     'classic', NULL, NULL, '#E11D48'),
  ('gift-mint-tea',           'شاي نعناع',       2,     'classic', NULL, NULL, '#16A34A'),
  ('gift-gold-chocolate',     'شوكولاتة',        3,     'classic', NULL, NULL, '#B45309'),
  ('gift-velvet-rose',        'وردة',            5,     'classic', NULL, NULL, '#E11D48'),
  ('gift-ice-cream',          'آيس كريم',        8,     'classic', NULL, NULL, '#F59E0B'),
  ('gift-royal-coffee',       'قهوة',            10,    'classic', NULL, NULL, '#D4AF37'),
  ('gift-party-balloons',     'بالونات',         12,    'classic', NULL, NULL, '#EF4444'),
  ('gift-glow-star',          'نجمة مضيئة',      15,    'classic', NULL, NULL, '#F59E0B'),
  ('gift-crystal-butterfly',  'فراشة',           18,    'classic', NULL, NULL, '#0284C7'),
  ('gift-ruby-heart',         'ياقوت',           20,    'classic', NULL, NULL, '#DC2626'),
  ('gift-studio-mic',         'ميكروفون',        25,    'classic', NULL, NULL, '#D4AF37'),
  ('gift-pro-camera',         'كاميرا',          28,    'classic', NULL, NULL, '#94A3B8'),
  ('gift-gold-headphones',    'سماعة ذهب',       30,    'classic', NULL, NULL, '#D4AF37'),
  ('gift-emerald-perfume',    'عطر',             35,    'classic', NULL, NULL, '#C89B3C'),
  ('gift-aviator-shades',     'نظارة شمس',       40,    'classic', NULL, NULL, '#D97706'),
  ('gift-birthday-cake',      'كعكة احتفال',     45,    'classic', NULL, NULL, '#F59E0B'),

  -- Romance & High Jewelry (50★ – 350★)
  ('gift-diamond-ring',       'خاتم ألماس',      50,    'classic', NULL, NULL, '#E2E8F0'),
  ('gift-rose-bouquet',       'باقة ورد',        60,    'classic', NULL, NULL, '#BE123C'),
  ('gift-golden-lion',        'أسد ذهبي',        75,    'classic', NULL, NULL, '#D97706'),
  ('gift-luxury-giftbox',     'صندوق هدايا',     80,    'classic', NULL, NULL, '#D4AF37'),
  ('gift-ocean-pearl',        'لؤلؤة',           90,    'classic', NULL, NULL, '#F1F5F9'),
  ('gift-royal-falcon',       'صقر',             100,   'limited', 1000, 920,  '#E5A00D'),
  ('gift-crystal-heart',      'قلب كريستال',     120,   'classic', NULL, NULL, '#38BDF8'),
  ('gift-heart-key',          'مفتاح القلب',     140,   'classic', NULL, NULL, '#D4AF37'),
  ('gift-royal-crown',        'تاج ملكي',        150,   'limited', 800,  685,  '#F59E0B'),
  ('gift-gold-butterfly',     'فراشة ذهب',       160,   'limited', 900,  900,  '#F59E0B'),
  ('gift-pharaoh-ankh',       'مفتاح الحياة',    180,   'limited', 800,  800,  '#0EA5E9'),
  ('gift-luxury-watch',       'ساعة سويسرية',    200,   'limited', 600,  480,  '#C89B3C'),
  ('gift-princess-tiara',     'تاج أميرة',       220,   'limited', 700,  700,  '#CBD5E1'),
  ('gift-pharaoh-sword',      'سيف فرعوني',      280,   'limited', 500,  500,  '#D4AF37'),
  ('gift-diamond-necklace',   'عقد ألماس',       350,   'limited', 500,  500,  '#10B981'),

  -- Supercars, Heritage & Royal Beasts (400★ – 4,500★)
  ('gift-superbike',          'دراجة نارية',     400,   'limited', 450,  450,  '#DC2626'),
  ('gift-nile-felucca',       'مركب نيلي',       450,   'limited', 400,  400,  '#B45309'),
  ('gift-ferrari-gt',         'فيراري',          500,   'limited', 300,  242,  '#DC2626'),
  ('gift-tut-mask',           'قناع توت',        650,   'limited', 350,  350,  '#EAB308'),
  ('gift-porsche-gt',         'بورش',            700,   'limited', 300,  300,  '#94A3B8'),
  ('gift-arabian-horse',      'حصان عربي',       850,   'limited', 300,  300,  '#D4AF37'),
  ('gift-speedboat',          'قارب سريع',       900,   'limited', 250,  250,  '#0284C7'),
  ('gift-lamborghini-svj',    'لامبورجيني',      1000,  'premium', 200,  164,  '#F59E0B'),
  ('gift-snow-wolf',          'ذئب ثلجي',        1400,  'premium', 180,  180,  '#38BDF8'),
  ('gift-mythic-phoenix',     'عنقاء',           1500,  'premium', 150,  118,  '#F97316'),
  ('gift-g-wagon',            'مرسيدس G-Class',  1600,  'premium', 160,  160,  '#D4AF37'),
  ('gift-white-tiger',        'نمر أبيض',        1800,  'premium', 150,  150,  '#38BDF8'),
  ('gift-vip-helicopter',     'هليكوبتر',        2000,  'premium', 140,  140,  '#D4AF37'),
  ('gift-royal-throne',       'عرش ملكي',        2200,  'premium', 120,  120,  '#DC2626'),
  ('gift-mclaren-p1',         'مكلارين',         2500,  'premium', 120,  120,  '#F97316'),
  ('gift-space-rocket',       'صاروخ فضائي',     2800,  'premium', 120,  120,  '#F59E0B'),
  ('gift-private-jet',        'طائرة خاصة',      3000,  'premium', 100,  74,   '#CBD5E1'),
  ('gift-rolls-royce',        'رولز رويس',       3500,  'premium', 90,   90,   '#D4AF37'),
  ('gift-blazing-meteor',     'نيزك مشتعل',      3800,  'premium', 90,   90,   '#F97316'),
  ('gift-eiffel-tower',       'برج إيفل',        4000,  'premium', 80,   80,   '#F59E0B'),
  ('gift-formula-one',        'فورمولا 1',       4500,  'premium', 75,   75,   '#EF4444'),

  -- Ultra-VIP Legends, Landmarks & Cosmic (5,000★ – 50,000★)
  ('gift-cyber-pyramid',      'هرم الجيزة',      5000,  'premium', 50,   38,   '#38BDF8'),
  ('gift-mega-yacht',         'يخت فاخر',        6000,  'premium', 50,   50,   '#0EA5E9'),
  ('gift-saturn-planet',      'كوكب زحل',        6500,  'premium', 45,   45,   '#D97706'),
  ('gift-bugatti-hyper',      'بوجاتي',          7500,  'premium', 25,   18,   '#D4AF37'),
  ('gift-burj-khalifa',       'برج خليفة',       8500,  'premium', 35,   35,   '#38BDF8'),
  ('gift-golden-dragon',      'تنين ذهبي',       9000,  'premium', 30,   30,   '#F59E0B'),
  ('gift-imperial-palace',    'قصر',             10000, 'premium', 10,   7,    '#FBBF24'),
  ('gift-flying-car',         'سيارة طائرة',     12000, 'premium', 20,   20,   '#06B6D4'),
  ('gift-cruise-ship',        'سفينة كروز',      14000, 'premium', 18,   18,   '#0284C7'),
  ('gift-private-island',     'جزيرة خاصة',      15000, 'premium', 15,   15,   '#10B981'),
  ('gift-starship',           'مركبة فضائية',    18000, 'premium', 12,   12,   '#38BDF8'),
  ('gift-future-city',        'مدينة مستقبلية',  25000, 'premium', 10,   10,   '#06B6D4'),
  ('gift-black-hole',         'ثقب أسود',        30000, 'premium', 8,    8,    '#F59E0B'),
  ('gift-egygram-galaxy',     'مجرة إيجي غرام',  50000, 'premium', 5,    5,    '#38BDF8')
ON CONFLICT (id) DO UPDATE
SET
  name = EXCLUDED.name,
  stars_cost = EXCLUDED.stars_cost,
  tier = EXCLUDED.tier,
  total_edition = COALESCE(public.gift_catalog.total_edition, EXCLUDED.total_edition),
  remaining_stock = COALESCE(public.gift_catalog.remaining_stock, EXCLUDED.remaining_stock),
  accent_color = EXCLUDED.accent_color;

-- 2) Egygram LIVE Streaming Rooms Table
CREATE TABLE IF NOT EXISTS public.live_streams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  host_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  host_name text NOT NULL DEFAULT 'مبدع إيجي غرام',
  host_handle text NOT NULL DEFAULT 'egygram',
  host_avatar text,
  host_verified boolean NOT NULL DEFAULT false,
  title text NOT NULL DEFAULT 'بث مباشر على إيجي غرام',
  category text NOT NULL DEFAULT 'عام',
  cover_url text,
  status text NOT NULL DEFAULT 'live' CHECK (status IN ('live', 'ended')),
  viewer_count integer NOT NULL DEFAULT 1 CHECK (viewer_count >= 0),
  likes_count integer NOT NULL DEFAULT 0 CHECK (likes_count >= 0),
  total_stars_earned integer NOT NULL DEFAULT 0 CHECK (total_stars_earned >= 0),
  started_at timestamptz NOT NULL DEFAULT now(),
  ended_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_live_streams_status_started ON public.live_streams (status, started_at DESC);
CREATE INDEX IF NOT EXISTS idx_live_streams_host_id ON public.live_streams (host_id);

-- 3) Live Stream Realtime Chat & Gift Broadcast Events Table
CREATE TABLE IF NOT EXISTS public.live_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  stream_id uuid NOT NULL REFERENCES public.live_streams(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  sender_name text NOT NULL DEFAULT 'عضو',
  sender_avatar text,
  message_type text NOT NULL DEFAULT 'chat' CHECK (message_type IN ('chat', 'gift', 'join')),
  body text NOT NULL DEFAULT '',
  gift_id text,
  gift_name text,
  gift_stars integer NOT NULL DEFAULT 0 CHECK (gift_stars >= 0),
  combo_count integer NOT NULL DEFAULT 1 CHECK (combo_count >= 1),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_live_messages_stream_created ON public.live_messages (stream_id, created_at DESC);

-- 4) Enable strict RLS on both Live tables
ALTER TABLE public.live_streams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.live_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "live_streams_select_authenticated" ON public.live_streams;
CREATE POLICY "live_streams_select_authenticated"
  ON public.live_streams FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "live_streams_insert_host" ON public.live_streams;
CREATE POLICY "live_streams_insert_host"
  ON public.live_streams FOR INSERT TO authenticated WITH CHECK (host_id = auth.uid());

DROP POLICY IF EXISTS "live_streams_update_host" ON public.live_streams;
CREATE POLICY "live_streams_update_host"
  ON public.live_streams FOR UPDATE TO authenticated USING (host_id = auth.uid()) WITH CHECK (host_id = auth.uid());

DROP POLICY IF EXISTS "live_messages_select_authenticated" ON public.live_messages;
CREATE POLICY "live_messages_select_authenticated"
  ON public.live_messages FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "live_messages_insert_chat_or_join" ON public.live_messages;
CREATE POLICY "live_messages_insert_chat_or_join"
  ON public.live_messages FOR INSERT TO authenticated
  WITH CHECK (sender_id = auth.uid() AND message_type IN ('chat', 'join') AND length(trim(body)) <= 400);

-- 5) Atomic SECURITY DEFINER RPC: Send 3D Gift Inside Live Stream
CREATE OR REPLACE FUNCTION public.send_live_gift(
  p_stream_id uuid,
  p_gift_id text,
  p_combo_count integer DEFAULT 1
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sender_id uuid := auth.uid();
  v_stream record;
  v_gift record;
  v_sender record;
  v_wallet record;
  v_combo integer := GREATEST(1, LEAST(COALESCE(p_combo_count, 1), 99));
  v_total_stars bigint;
  v_serial int := 1;
  v_edition_label text := 'إهداء لايف 3D';
  v_host_usd_cents bigint;
  v_msg_id uuid;
  v_idem text := 'live_gift:' || gen_random_uuid()::text;
BEGIN
  IF v_sender_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'يجب تسجيل الدخول لإرسال الهدايا.');
  END IF;

  SELECT * INTO v_stream FROM public.live_streams WHERE id = p_stream_id AND status = 'live' FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'البث المباشر غير نشط حالياً.');
  END IF;

  SELECT * INTO v_gift FROM public.gift_catalog WHERE id = p_gift_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'الهدية غير متاحة حالياً.');
  END IF;

  v_total_stars := v_gift.stars_cost;

  IF v_gift.total_edition IS NOT NULL THEN
    IF COALESCE(v_gift.remaining_stock, 0) <= 0 THEN
      RETURN jsonb_build_object('ok', false, 'error', 'نفدت نسخ هذه الهدية المحدودة.');
    END IF;
    v_serial := GREATEST(1, v_gift.total_edition - v_gift.remaining_stock + 1);
    UPDATE public.gift_catalog SET remaining_stock = remaining_stock - 1 WHERE id = v_gift.id;
    v_edition_label := '#' || v_serial::text || '/' || v_gift.total_edition::text;
  END IF;

  INSERT INTO public.wallet_accounts (user_id) VALUES (v_sender_id) ON CONFLICT (user_id) DO NOTHING;
  SELECT * INTO v_wallet FROM public.wallet_accounts WHERE user_id = v_sender_id FOR UPDATE;

  IF COALESCE(v_wallet.stars_balance, 0) < v_total_stars THEN
    RETURN jsonb_build_object('ok', false, 'error', 'رصيد النجوم لا يكفي لإرسال هذه الهدية.');
  END IF;

  UPDATE public.wallet_accounts
  SET stars_balance = stars_balance - v_total_stars,
      updated_at = now()
  WHERE user_id = v_sender_id;

  v_host_usd_cents := GREATEST(1, ROUND(v_total_stars * 1.05));
  INSERT INTO public.wallet_accounts (user_id) VALUES (v_stream.host_id) ON CONFLICT (user_id) DO NOTHING;
  UPDATE public.wallet_accounts
  SET creator_usd_cents = creator_usd_cents + v_host_usd_cents,
      updated_at = now()
  WHERE user_id = v_stream.host_id;

  UPDATE public.live_streams
  SET total_stars_earned = total_stars_earned + v_total_stars
  WHERE id = v_stream.id;

  INSERT INTO public.owned_gifts (
    gift_id, gift_name, owner_user_id, sender_user_id, serial_number, edition_label, stars_cost
  )
  VALUES (
    v_gift.id, v_gift.name, v_stream.host_id, v_sender_id, v_serial, v_edition_label, v_total_stars
  );

  INSERT INTO public.ledger_entries (
    account_user_id, bucket, delta_amount, reference_type, reference_id, idempotency_key, description
  )
  VALUES (
    v_sender_id, 'stars', -v_total_stars, 'live_gift_sent', v_stream.id::text, v_idem || ':sender',
    'إهداء لايف: ' || v_gift.name || ' إلى ' || v_stream.host_name
  );

  IF v_stream.host_id <> v_sender_id THEN
    INSERT INTO public.ledger_entries (
      account_user_id, bucket, delta_amount, reference_type, reference_id, idempotency_key, description
    )
    VALUES (
      v_stream.host_id, 'creator_usd', v_host_usd_cents, 'live_gift_received', v_stream.id::text, v_idem || ':host',
      'هدية لايف 3D: ' || v_gift.name
    );
  END IF;

  SELECT full_name, avatar_url INTO v_sender FROM public.profiles WHERE id = v_sender_id;

  INSERT INTO public.live_messages (
    stream_id, sender_id, sender_name, sender_avatar,
    message_type, body, gift_id, gift_name, gift_stars, combo_count
  )
  VALUES (
    v_stream.id, v_sender_id, COALESCE(v_sender.full_name, 'عضو إيجي غرام'), v_sender.avatar_url,
    'gift', 'أرسل ' || v_gift.name || ' (' || v_total_stars::text || ' ★)', v_gift.id, v_gift.name, v_total_stars::int, v_combo
  )
  RETURNING id INTO v_msg_id;

  RETURN jsonb_build_object(
    'ok', true,
    'message_id', v_msg_id,
    'stars_balance', v_wallet.stars_balance - v_total_stars,
    'edition_label', v_edition_label,
    'total_stars_earned', v_stream.total_stars_earned + v_total_stars
  );
END;
$$;

REVOKE ALL ON FUNCTION public.send_live_gift(uuid, text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.send_live_gift(uuid, text, integer) TO authenticated;

CREATE OR REPLACE FUNCTION public.like_live_stream(p_stream_id uuid, p_delta integer DEFAULT 1)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_likes integer;
BEGIN
  IF auth.uid() IS NULL THEN RETURN 0; END IF;
  UPDATE public.live_streams
  SET likes_count = likes_count + GREATEST(1, LEAST(COALESCE(p_delta, 1), 20))
  WHERE id = p_stream_id AND status = 'live'
  RETURNING likes_count INTO v_likes;
  RETURN COALESCE(v_likes, 0);
END;
$$;

REVOKE ALL ON FUNCTION public.like_live_stream(uuid, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.like_live_stream(uuid, integer) TO authenticated;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'live_streams') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.live_streams;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'live_messages') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.live_messages;
  END IF;
END;
$$;
