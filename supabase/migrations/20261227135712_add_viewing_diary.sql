-- Optional dated viewing entries. Multiple entries per title support rewatches.
CREATE TABLE IF NOT EXISTS public.user_viewing_diary (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  media_id integer NOT NULL CHECK (media_id > 0),
  media_type text NOT NULL CHECK (media_type IN ('movie', 'tv')),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200),
  watched_on date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_viewing_diary_user_date
  ON public.user_viewing_diary (user_id, watched_on DESC, id);
ALTER TABLE public.user_viewing_diary ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'user_viewing_diary' AND policyname = 'viewing_diary_own') THEN
    CREATE POLICY viewing_diary_own ON public.user_viewing_diary
      FOR ALL TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
  END IF;
END $$;
REVOKE ALL ON public.user_viewing_diary FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_viewing_diary TO authenticated;
