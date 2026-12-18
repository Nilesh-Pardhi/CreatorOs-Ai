-- CreatorOS AI — Migration 003: AI Script Generator structured 6-section columns
-- Run after 002_idea_generator_fields.sql in Supabase SQL Editor.

ALTER TABLE public.scripts
  ADD COLUMN IF NOT EXISTS content_niche TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS target_audience TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS video_duration TEXT NOT NULL DEFAULT '45 seconds',
  ADD COLUMN IF NOT EXISTS introduction TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS example_or_story TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS conclusion TEXT NOT NULL DEFAULT '';
