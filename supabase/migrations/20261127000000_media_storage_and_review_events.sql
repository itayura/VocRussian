-- Privyetik Media Storage Bucket + Append-Only Review Events (FSRS / Scale)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'privyetik-media',
  'privyetik-media',
  true,
  2097152,
  ARRAY['image/webp', 'image/png', 'image/jpeg', 'audio/mpeg', 'audio/ogg', 'audio/webm']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read access for privyetik-media" ON storage.objects;
CREATE POLICY "Public read access for privyetik-media"
  ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'privyetik-media');

-- Append-only, idempotent vocabulary review events table
CREATE TABLE IF NOT EXISTS public.voc_review_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  word_id text NOT NULL,
  review_id text NOT NULL,
  correct boolean NOT NULL,
  rating text NOT NULL,
  mode text,
  stability double precision,
  difficulty double precision,
  interval_days double precision,
  xp_gained integer NOT NULL DEFAULT 0,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT voc_review_events_user_review_unique UNIQUE (user_id, review_id)
);

CREATE INDEX IF NOT EXISTS voc_review_events_user_occurred_idx
  ON public.voc_review_events (user_id, occurred_at DESC);

ALTER TABLE public.voc_review_events ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.voc_review_events FROM anon, public;
GRANT SELECT, INSERT ON public.voc_review_events TO authenticated;

DROP POLICY IF EXISTS "Users can view their own review events" ON public.voc_review_events;
CREATE POLICY "Users can view their own review events"
  ON public.voc_review_events
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own review events" ON public.voc_review_events;
CREATE POLICY "Users can insert their own review events"
  ON public.voc_review_events
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);
