-- CreatorOS AI — Migration 005: Content Calendar Planning fields & statuses
-- Run after 004_caption_generator_fields.sql in Supabase SQL Editor.

-- 1. Migrate legacy 'Scheduled' rows to 'Ready' before updating constraint
UPDATE public.content_calendar
SET status = 'Ready'
WHERE status = 'Scheduled';

-- 2. Replace status check constraint with Idea, Draft, Ready, Published
ALTER TABLE public.content_calendar
  DROP CONSTRAINT IF EXISTS content_calendar_status_check;

ALTER TABLE public.content_calendar
  ALTER COLUMN status SET DEFAULT 'Idea',
  ADD CONSTRAINT content_calendar_status_check
    CHECK (status IN ('Idea', 'Draft', 'Ready', 'Published'));

-- 3. Add caption and script reference columns for content planning
ALTER TABLE public.content_calendar
  ADD COLUMN IF NOT EXISTS caption TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS script_id UUID REFERENCES public.scripts(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS script_title TEXT NOT NULL DEFAULT '';
