-- CreatorOS AI — Migration 002: AI Content Idea Generator fields & usage-limit index
-- Run after 001_initial_schema.sql in Supabase SQL Editor.

ALTER TABLE public.content_ideas
  ADD COLUMN IF NOT EXISTS description TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS target_audience TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS content_type TEXT NOT NULL DEFAULT '';

-- Index to efficiently enforce daily/monthly generation limits per user
CREATE INDEX IF NOT EXISTS idx_usage_logs_user_action_created
  ON public.usage_logs (user_id, action_type, created_at DESC);
