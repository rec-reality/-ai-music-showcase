-- Optional schema upgrade for AUDIOVERSE v2
-- Run in Supabase SQL Editor to enable 0.01s decimal lyric timestamps,
-- pre-computed audio waveform peaks, and AI Liner Notes metadata.
-- All changes are backward-compatible with existing data.

ALTER TABLE lyrics
  ALTER COLUMN time TYPE DOUBLE PRECISION;

ALTER TABLE songs
  ADD COLUMN IF NOT EXISTS peaks JSONB,
  ADD COLUMN IF NOT EXISTS bpm INTEGER,
  ADD COLUMN IF NOT EXISTS musical_key TEXT,
  ADD COLUMN IF NOT EXISTS concept TEXT,
  ADD COLUMN IF NOT EXISTS prompt TEXT;
