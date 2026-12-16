-- ============================================================================
-- Egygram Phase v4: 8 Free High-Retention Features
-- (Repost & Quote, Interactive Polls, 24h Status Notes, Saved Collections,
--  Streaks & Badges, Page Shops, Weekly Challenges, Multi-Photo Carousels)
-- ============================================================================

-- 1. Repost & Quote Posts + Streaks/Badges + Saved Collections
ALTER TABLE public.posts
  ADD COLUMN IF NOT EXISTS quoted_post_id uuid REFERENCES public.posts(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reposts_count integer NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_posts_quoted_post_id ON public.posts(quoted_post_id);

ALTER TABLE public.post_saves
  ADD COLUMN IF NOT EXISTS collection_name text NOT NULL DEFAULT 'العناصر المحفوظة';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'post_saves' AND policyname = 'Users can update own saved collection'
  ) THEN
    CREATE POLICY "Users can update own saved collection"
      ON public.post_saves FOR UPDATE
      TO authenticated
      USING ((select auth.uid()) = user_id)
      WITH CHECK ((select auth.uid()) = user_id);
  END IF;
END $$;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS streak_days integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS last_active_date date DEFAULT CURRENT_DATE,
  ADD COLUMN IF NOT EXISTS badges text[] NOT NULL DEFAULT ARRAY['رائد مؤسس']::text[];

-- 2. Reposts Table + Trigger
CREATE TABLE IF NOT EXISTS public.post_reposts (
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_post_reposts_user_id ON public.post_reposts(user_id);

ALTER TABLE public.post_reposts ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'post_reposts' AND policyname = 'Reposts are publicly viewable'
  ) THEN
    CREATE POLICY "Reposts are publicly viewable"
      ON public.post_reposts FOR SELECT
      USING (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'post_reposts' AND policyname = 'Users can manage own reposts'
  ) THEN
    CREATE POLICY "Users can manage own reposts"
      ON public.post_reposts FOR INSERT
      TO authenticated
      WITH CHECK ((select auth.uid()) = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'post_reposts' AND policyname = 'Users can remove own reposts'
  ) THEN
    CREATE POLICY "Users can remove own reposts"
      ON public.post_reposts FOR DELETE
      TO authenticated
      USING ((select auth.uid()) = user_id);
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.sync_post_reposts_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.posts SET reposts_count = GREATEST(0, reposts_count + 1) WHERE id = NEW.post_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.posts SET reposts_count = GREATEST(0, reposts_count - 1) WHERE id = OLD.post_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'trg_sync_post_reposts_count'
  ) THEN
    CREATE TRIGGER trg_sync_post_reposts_count
      AFTER INSERT OR DELETE ON public.post_reposts
      FOR EACH ROW EXECUTE FUNCTION public.sync_post_reposts_count();
  END IF;
END $$;

-- 3. Interactive Polls & Votes
CREATE TABLE IF NOT EXISTS public.post_polls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  question text NOT NULL,
  options jsonb NOT NULL DEFAULT '[]'::jsonb,
  ends_at timestamptz NOT NULL DEFAULT (now() + interval '7 days'),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_post_polls_post_id ON public.post_polls(post_id);

ALTER TABLE public.post_polls ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'post_polls' AND policyname = 'Polls are publicly viewable'
  ) THEN
    CREATE POLICY "Polls are publicly viewable"
      ON public.post_polls FOR SELECT
      USING (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'post_polls' AND policyname = 'Post owners can create polls'
  ) THEN
    CREATE POLICY "Post owners can create polls"
      ON public.post_polls FOR INSERT
      TO authenticated
      WITH CHECK (
        EXISTS (
          SELECT 1 FROM public.posts p
          WHERE p.id = post_id AND p.author_user_id = (select auth.uid())
        )
      );
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.post_poll_votes (
  poll_id uuid NOT NULL REFERENCES public.post_polls(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  option_index integer NOT NULL CHECK (option_index >= 0 AND option_index < 6),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (poll_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_post_poll_votes_user_id ON public.post_poll_votes(user_id);

ALTER TABLE public.post_poll_votes ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'post_poll_votes' AND policyname = 'Users can view poll votes'
  ) THEN
    CREATE POLICY "Users can view poll votes"
      ON public.post_poll_votes FOR SELECT
      TO authenticated
      USING (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'post_poll_votes' AND policyname = 'Users can insert own poll vote'
  ) THEN
    CREATE POLICY "Users can insert own poll vote"
      ON public.post_poll_votes FOR INSERT
      TO authenticated
      WITH CHECK ((select auth.uid()) = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'post_poll_votes' AND policyname = 'Users can update own poll vote'
  ) THEN
    CREATE POLICY "Users can update own poll vote"
      ON public.post_poll_votes FOR UPDATE
      TO authenticated
      USING ((select auth.uid()) = user_id)
      WITH CHECK ((select auth.uid()) = user_id);
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.vote_in_poll(p_poll_id uuid, p_option_index integer)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_poll public.post_polls%ROWTYPE;
  v_prev_option integer;
  v_options jsonb;
  v_len integer;
  i integer;
  v_cur jsonb;
  v_votes integer;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'NOT_AUTHENTICATED';
  END IF;

  SELECT * INTO v_poll FROM public.post_polls WHERE id = p_poll_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'POLL_NOT_FOUND';
  END IF;

  v_len := jsonb_array_length(v_poll.options);
  IF p_option_index < 0 OR p_option_index >= v_len THEN
    RAISE EXCEPTION 'INVALID_OPTION';
  END IF;

  SELECT option_index INTO v_prev_option
  FROM public.post_poll_votes
  WHERE poll_id = p_poll_id AND user_id = v_uid;

  IF FOUND THEN
    IF v_prev_option = p_option_index THEN
      RETURN jsonb_build_object('ok', true, 'options', v_poll.options, 'voted_index', p_option_index);
    END IF;
    UPDATE public.post_poll_votes
      SET option_index = p_option_index, created_at = now()
      WHERE poll_id = p_poll_id AND user_id = v_uid;
  ELSE
    INSERT INTO public.post_poll_votes (poll_id, user_id, option_index)
    VALUES (p_poll_id, v_uid, p_option_index);
    v_prev_option := -1;
  END IF;

  v_options := '[]'::jsonb;
  FOR i IN 0..(v_len - 1) LOOP
    v_cur := v_poll.options -> i;
    v_votes := COALESCE((v_cur ->> 'votes')::integer, 0);
    IF i = v_prev_option THEN
      v_votes := GREATEST(0, v_votes - 1);
    ELSIF i = p_option_index THEN
      v_votes := v_votes + 1;
    END IF;
    v_options := v_options || jsonb_build_array(
      jsonb_set(v_cur, '{votes}', to_jsonb(v_votes))
    );
  END LOOP;

  UPDATE public.post_polls SET options = v_options WHERE id = p_poll_id;

  RETURN jsonb_build_object('ok', true, 'options', v_options, 'voted_index', p_option_index);
END;
$$;

-- 4. 24h Status Notes (Instagram Notes style)
CREATE TABLE IF NOT EXISTS public.status_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  note_text text NOT NULL CHECK (char_length(note_text) BETWEEN 1 AND 80),
  mood_tag text NOT NULL DEFAULT '',
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '24 hours'),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_status_notes_expires ON public.status_notes(expires_at);
CREATE INDEX IF NOT EXISTS idx_status_notes_user_id ON public.status_notes(user_id);

ALTER TABLE public.status_notes ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'status_notes' AND policyname = 'Active status notes are viewable'
  ) THEN
    CREATE POLICY "Active status notes are viewable"
      ON public.status_notes FOR SELECT
      TO authenticated
      USING (expires_at > now());
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'status_notes' AND policyname = 'Users manage own status notes'
  ) THEN
    CREATE POLICY "Users manage own status notes"
      ON public.status_notes FOR ALL
      TO authenticated
      USING ((select auth.uid()) = user_id)
      WITH CHECK ((select auth.uid()) = user_id);
  END IF;
END $$;

-- 5. Daily Check-In Streaks & Badges RPC
CREATE OR REPLACE FUNCTION public.record_daily_checkin()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_prof public.profiles%ROWTYPE;
  v_today date := CURRENT_DATE;
  v_next_streak integer;
  v_badges text[];
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'NOT_AUTHENTICATED';
  END IF;

  SELECT * INTO v_prof FROM public.profiles WHERE id = v_uid FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false);
  END IF;

  IF v_prof.last_active_date = v_today THEN
    RETURN jsonb_build_object(
      'ok', true,
      'streak_days', COALESCE(v_prof.streak_days, 1),
      'badges', COALESCE(v_prof.badges, ARRAY['رائد مؤسس']::text[])
    );
  END IF;

  IF v_prof.last_active_date = (v_today - 1) THEN
    v_next_streak := COALESCE(v_prof.streak_days, 0) + 1;
  ELSE
    v_next_streak := 1;
  END IF;

  v_badges := COALESCE(v_prof.badges, ARRAY[]::text[]);
  IF NOT ('رائد مؤسس' = ANY(v_badges)) THEN
    v_badges := array_append(v_badges, 'رائد مؤسس');
  END IF;
  IF v_next_streak >= 7 AND NOT ('سلسلة 7 أيام' = ANY(v_badges)) THEN
    v_badges := array_append(v_badges, 'سلسلة 7 أيام');
  END IF;
  IF COALESCE(v_prof.posts_count, 0) >= 3 AND NOT ('صانع محتوى نشط' = ANY(v_badges)) THEN
    v_badges := array_append(v_badges, 'صانع محتوى نشط');
  END IF;

  UPDATE public.profiles
    SET streak_days = v_next_streak,
        last_active_date = v_today,
        badges = v_badges
    WHERE id = v_uid;

  RETURN jsonb_build_object(
    'ok', true,
    'streak_days', v_next_streak,
    'badges', v_badges
  );
END;
$$;

-- 6. Page Shops
CREATE TABLE IF NOT EXISTS public.page_shop_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  page_id uuid NOT NULL REFERENCES public.pages(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  price_label text NOT NULL,
  image_url text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT 'منتجات وخدمات',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_page_shop_page_id ON public.page_shop_items(page_id);

ALTER TABLE public.page_shop_items ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'page_shop_items' AND policyname = 'Active shop items are publicly viewable'
  ) THEN
    CREATE POLICY "Active shop items are publicly viewable"
      ON public.page_shop_items FOR SELECT
      USING (is_active = true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'page_shop_items' AND policyname = 'Page managers manage own shop items'
  ) THEN
    CREATE POLICY "Page managers manage own shop items"
      ON public.page_shop_items FOR ALL
      TO authenticated
      USING (public.is_page_manager(page_id, (select auth.uid())))
      WITH CHECK (public.is_page_manager(page_id, (select auth.uid())));
  END IF;
END $$;

-- 7. Weekly Community Challenges
CREATE TABLE IF NOT EXISTS public.weekly_challenges (
  id text PRIMARY KEY,
  title text NOT NULL,
  hashtag text NOT NULL,
  description text NOT NULL,
  prize_gift_id text NOT NULL DEFAULT 'gift-royal-crown',
  prize_label text NOT NULL,
  ends_at timestamptz NOT NULL DEFAULT (now() + interval '7 days'),
  entries_count integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.weekly_challenges ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'weekly_challenges' AND policyname = 'Active challenges are publicly viewable'
  ) THEN
    CREATE POLICY "Active challenges are publicly viewable"
      ON public.weekly_challenges FOR SELECT
      USING (is_active = true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'weekly_challenges' AND policyname = 'Admins manage weekly challenges'
  ) THEN
    CREATE POLICY "Admins manage weekly challenges"
      ON public.weekly_challenges FOR ALL
      TO authenticated
      USING (public.is_platform_admin((select auth.uid())))
      WITH CHECK (public.is_platform_admin((select auth.uid())));
  END IF;
END $$;

DO $$
BEGIN
  INSERT INTO public.weekly_challenges (id, title, hashtag, description, prize_gift_id, prize_label, entries_count)
  VALUES
    (
      'ch-golden-hour',
      'تحدي الساعة الذهبية في مدينتك · Golden Hour Challenge',
      '#الساعة_الذهبية',
      'شارك أفضل صورة التقطتها وقت الغروب أو الشروق في القاهرة أو أي مدينة حول العالم.',
      'gift-royal-crown',
      'تاج الملوك الذهبي 3D #001 + 250 ★',
      142
    ),
    (
      'ch-arabic-ui',
      'تحدي تصميم وإبداع واجهات المستقبل · Design & Tech Sprint',
      '#تصميم_المستقبل',
      'انشر فكرة تطبيق، تصميم واجهة، أو أداة تقنية ذكية باللغتين العربية والإنجليزية.',
      'gift-prism-pyramid',
      'هرم الموشور الضوئي 3D #001 + 500 ★',
      89
    )
  ON CONFLICT (id) DO NOTHING;
END $$;
